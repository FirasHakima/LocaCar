import prisma from '../database/prisma.js';

export const listAgencies = ({ page, limit }, db = prisma) => {
  const skip = (page - 1) * limit;
  return Promise.all([
    db.agency.findMany({ skip, take: limit, orderBy: { id: 'asc' } }),
    db.agency.count(),
  ]).then(([data, total]) => ({ data, total, page, limit }));
};

export const getAgencyById = (id, db = prisma) =>
  db.agency.findUnique({ where: { id } });

export const createAgency = (data, db = prisma) =>
  db.agency.create({ data });

export const updateAgency = (id, data, db = prisma) =>
  db.agency.update({ where: { id }, data });

export const deleteAgency = (id, db = prisma) =>
  db.agency.delete({ where: { id } });

export const countVehiclesByAgency = (agencyId, db = prisma) =>
  db.vehicle.count({ where: { agencyId } });
