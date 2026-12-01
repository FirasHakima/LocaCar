import AppError from '../utils/AppError.js';
import prisma from '../database/prisma.js';
import * as reservationRepo from '../repositories/reservation.repository.js';
import * as vehicleRepo from '../repositories/vehicle.repository.js';
import * as customerRepo from '../repositories/customer.repository.js';

const calculateDays = (startDate, endDate) => {
  const diffMs = new Date(endDate).getTime() - new Date(startDate).getTime();
  return Math.max(1, Math.ceil(diffMs / 86400000));
};

const buildReservationFilters = ({ customerId, vehicleId, status }) => {
  const where = {};
  if (customerId) where.customerId = Number(customerId);
  if (vehicleId) where.vehicleId = Number(vehicleId);
  if (status) where.status = status;
  return where;
};

export const getReservations = async ({ page, limit, customerId, vehicleId, status }, actor) => {
  const where = buildReservationFilters({ customerId, vehicleId, status });
  if (actor.role === 'CLIENT') {
    const customer = await customerRepo.getCustomerByUserId(actor.id);
    if (!customer) {
      throw new AppError(409, 'CLIENT_PROFILE_REQUIRED', 'Client profile is required before accessing reservations.');
    }
    where.customerId = customer.id;
  }

  const [data, total] = await Promise.all([
    reservationRepo.listReservations({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    reservationRepo.countReservations(where),
  ]);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getReservationById = async (id, actor) => {
  const reservation = await reservationRepo.getReservationById(id);
  if (!reservation) throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found.');
  if (actor.role === 'CLIENT') {
    const customer = await customerRepo.getCustomerByUserId(actor.id);
    if (!customer || reservation.customerId !== customer.id) {
      throw new AppError(403, 'FORBIDDEN', 'You cannot access this reservation.');
    }
  }
  return reservation;
};

export const getRecentReservations = async (limit) => {
  const data = await reservationRepo.getRecentReservations(limit);
  return data;
};

export const createReservation = async (payload, actor) => {
  const startDate = new Date(payload.startDate);
  const endDate = new Date(payload.endDate);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new AppError(400, 'BAD_DATES', 'Dates are invalid.');
  }

  if (endDate <= startDate) {
    throw new AppError(400, 'INVALID_DATE_RANGE', 'endDate must be after startDate.');
  }

  if (startDate < new Date(new Date().toISOString().slice(0, 10))) {
    throw new AppError(400, 'PAST_START_DATE', 'startDate cannot be in the past.');
  }

  let customerId = payload.customerId;

  if (actor.role === 'CLIENT') {
    const customer = await customerRepo.getCustomerByUserId(actor.id);
    if (!customer) {
      throw new AppError(409, 'CLIENT_PROFILE_REQUIRED', 'Client profile is required before making reservations.');
    }
    customerId = customer.id;
  }

  if (!customerId) {
    throw new AppError(400, 'MISSING_CUSTOMER', 'customerId is required.');
  }

  const customer = await prisma.customer.findUnique({ where: { id: Number(customerId) } });
  if (!customer) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');

  const vehicle = await vehicleRepo.getVehicleById(Number(payload.vehicleId));
  if (!vehicle) throw new AppError(404, 'VEHICLE_NOT_FOUND', 'Vehicle not found.');

  if (!vehicle.isAvailable) {
    throw new AppError(409, 'VEHICLE_UNAVAILABLE', 'Vehicle is unavailable for this period.');
  }

  const overlapping = await reservationRepo.findOverlappingReservations(Number(payload.vehicleId), startDate, endDate);
  if (overlapping.length) {
    throw new AppError(409, 'RESERVATION_OVERLAP', 'The selected period conflicts with an existing reservation.');
  }

  const days = calculateDays(startDate, endDate);
  const totalPrice = (Number(vehicle.dailyPrice) * days).toFixed(2);

  const reservation = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Vehicle WHERE id = ${vehicle.id} FOR UPDATE`;

    const stillExists = await tx.vehicle.findUnique({ where: { id: vehicle.id } });
    if (!stillExists) throw new AppError(404, 'VEHICLE_NOT_FOUND', 'Vehicle not found.');

    const stillOverlapping = await tx.reservation.findMany({
      where: {
        vehicleId: vehicle.id,
        status: { in: ['PENDING', 'CONFIRMED'] },
        startDate: { lt: endDate },
        endDate: { gt: startDate },
      },
    });

    if (stillOverlapping.length) {
      throw new AppError(409, 'RESERVATION_OVERLAP', 'The selected period conflicts with an existing reservation.');
    }

    return tx.reservation.create({
      data: {
        customerId: customer.id,
        vehicleId: vehicle.id,
        startDate,
        endDate,
        totalPrice,
        status: 'PENDING',
      },
      include: { vehicle: true, customer: true },
    });
  });

  return reservation;
};

export const cancelReservation = async (id, actor) => {
  const reservation = await reservationRepo.getReservationById(id);
  if (!reservation) throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found.');
  const allowed = actor.role === 'ADMIN' || actor.role === 'AGENT' ||
    (actor.role === 'CLIENT' && reservation.customerId === (await customerRepo.getCustomerByUserId(actor.id))?.id);
  if (!allowed) throw new AppError(403, 'FORBIDDEN', 'You cannot cancel this reservation.');
  if (!['PENDING', 'CONFIRMED'].includes(reservation.status)) throw new AppError(409, 'INVALID_STATUS', 'Only pending or confirmed reservations can be cancelled.');

  return prisma.$transaction(async (tx) => {
    const current = await tx.reservation.findUnique({ where: { id } });
    if (!current) throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found.');
    if (!['PENDING', 'CONFIRMED'].includes(current.status)) throw new AppError(409, 'INVALID_STATUS', 'Only pending or confirmed reservations can be cancelled.');
    return tx.reservation.update({ where: { id }, data: { status: 'CANCELLED' } });
  });
};

export const confirmReservation = async (id) => {
  const reservation = await reservationRepo.getReservationById(id);
  if (!reservation) throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found.');
  if (reservation.status !== 'PENDING') throw new AppError(409, 'INVALID_STATUS', 'Only pending reservations can be confirmed.');

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Vehicle WHERE id = ${reservation.vehicleId} FOR UPDATE`;
    const vehicle = await tx.vehicle.findUnique({ where: { id: reservation.vehicleId } });
    if (!vehicle || !vehicle.isAvailable) throw new AppError(409, 'VEHICLE_UNAVAILABLE', 'Vehicle is unavailable.');
    const overlap = await tx.reservation.findMany({
      where: {
        vehicleId: reservation.vehicleId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        id: { not: reservation.id },
        startDate: { lt: reservation.endDate },
        endDate: { gt: reservation.startDate },
      },
    });
    if (overlap.length) throw new AppError(409, 'RESERVATION_OVERLAP', 'This reservation overlaps another active booking.');
    return tx.reservation.update({ where: { id }, data: { status: 'CONFIRMED' } });
  });
};

export const completeReservation = async (id) => {
  const reservation = await reservationRepo.getReservationById(id);
  if (!reservation) throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found.');
  if (reservation.status !== 'CONFIRMED') throw new AppError(409, 'INVALID_STATUS', 'Only confirmed reservations can be completed.');
  return reservationRepo.updateReservation(id, { status: 'COMPLETED' });
};
