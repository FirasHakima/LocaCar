import AppError from '../utils/AppError.js';
import * as customerRepo from '../repositories/customer.repository.js';

export const listCustomers = async ({ page, limit }) => {
  const result = await customerRepo.listCustomers({ page, limit });
  return {
    data: result.data,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: Math.ceil(result.total / result.limit),
    },
  };
};

export const getCustomer = async (id, actor) => {
  const customer = await customerRepo.getCustomerById(id);
  if (!customer) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');

  if (actor.role === 'CLIENT' && customer.userId !== actor.id) {
    throw new AppError(403, 'FORBIDDEN', 'You can only access your own profile.');
  }

  return customer;
};

export const getCustomerByUser = async (userId) => {
  const customer = await customerRepo.getCustomerByUserId(userId);
  if (!customer) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer profile not found.');
  return customer;
};

export const createCustomer = async (payload, userId) => {
  const existing = await customerRepo.getCustomerByUserId(userId);
  if (existing) {
    throw new AppError(409, 'CUSTOMER_ALREADY_EXISTS', 'This user already has a customer profile.', []);
  }
  const customer = await customerRepo.createCustomer({ ...payload, userId });
  return customer;
};

export const updateCustomer = async (id, payload, actor) => {
  const customer = await customerRepo.getCustomerById(id);
  if (!customer) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');

  if (actor.role === 'CLIENT' && customer.userId !== actor.id) {
    throw new AppError(403, 'FORBIDDEN', 'You can only modify your own profile.');
  }

  if (actor.role === 'CLIENT') {
    delete payload.userId;
    delete payload.role;
  }

  return customerRepo.updateCustomer(id, payload);
};

export const deleteCustomer = async (id) => {
  const existing = await customerRepo.getCustomerById(id);
  if (!existing) throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  const active = await customerRepo.hasActiveReservations(id);
  if (active) {
    throw new AppError(409, 'CUSTOMER_HAS_ACTIVE_RESERVATIONS', 'This customer has active reservations and cannot be deleted.', []);
  }
  await customerRepo.deleteCustomer(id);
};
