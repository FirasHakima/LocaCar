import prisma from '../database/prisma.js';

export const listReservations = ({ where, orderBy, skip, take }, db = prisma) =>
  db.reservation.findMany({ where, orderBy, skip, take, include: { customer: true, vehicle: true } });

export const countReservations = (where, db = prisma) => db.reservation.count({ where });

export const getReservationById = (id, db = prisma) =>
  db.reservation.findUnique({ where: { id }, include: { customer: true, vehicle: true } });

export const createReservation = (data, db = prisma) =>
  db.reservation.create({ data, include: { customer: true, vehicle: true } });

export const updateReservation = (id, data, db = prisma) =>
  db.reservation.update({ where: { id }, data, include: { customer: true, vehicle: true } });

export const getRecentReservations = (limit, db = prisma) =>
  db.reservation.findMany({
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: { customer: true, vehicle: true },
  });

export const findOverlappingReservations = (vehicleId, startDate, endDate, db = prisma) =>
  db.reservation.findMany({
    where: {
      vehicleId,
      status: { in: ['PENDING', 'CONFIRMED'] },
      startDate: { lt: endDate },
      endDate: { gt: startDate },
    },
  });
