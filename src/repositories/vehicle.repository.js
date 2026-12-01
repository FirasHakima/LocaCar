import prisma from '../database/prisma.js';

export const listVehicles = ({ where, orderBy, skip, take }, db = prisma) =>
  db.vehicle.findMany({ where, orderBy, skip, take, include: { agency: true } });

export const countVehicles = (where, db = prisma) => db.vehicle.count({ where });

export const getVehicleById = (id, db = prisma) =>
  db.vehicle.findUnique({ where: { id }, include: { agency: true } });

export const createVehicle = (data, db = prisma) =>
  db.vehicle.create({ data, include: { agency: true } });

export const updateVehicle = (id, data, db = prisma) =>
  db.vehicle.update({ where: { id }, data, include: { agency: true } });

export const deleteVehicle = (id, db = prisma) =>
  db.vehicle.delete({ where: { id } });

export const hasActiveReservation = (vehicleId, db = prisma) =>
  db.reservation.findFirst({
    where: {
      vehicleId,
      status: { in: ['PENDING', 'CONFIRMED'] },
    },
  });
