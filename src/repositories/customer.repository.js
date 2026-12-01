import prisma from '../database/prisma.js';

export const listCustomers = ({ page, limit }, db = prisma) => {
  const skip = (page - 1) * limit;
  return Promise.all([
    db.customer.findMany({ skip, take: limit, orderBy: { id: 'asc' } }),
    db.customer.count(),
  ]).then(([data, total]) => ({ data, total, page, limit }));
};

export const getCustomerById = (id, db = prisma) =>
  db.customer.findUnique({ where: { id }, include: { user: true } });

export const getCustomerByUserId = (userId, db = prisma) =>
  db.customer.findUnique({ where: { userId }, include: { user: true } });

export const createCustomer = (data, db = prisma) =>
  db.customer.create({ data, include: { user: true } });

export const updateCustomer = (id, data, db = prisma) =>
  db.customer.update({ where: { id }, data, include: { user: true } });

export const deleteCustomer = (id, db = prisma) => db.customer.delete({ where: { id } });

export const hasActiveReservations = (customerId, db = prisma) =>
  db.reservation.findFirst({
    where: {
      customerId,
      status: { in: ['PENDING', 'CONFIRMED'] },
    },
  });
