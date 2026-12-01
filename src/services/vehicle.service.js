import AppError from '../utils/AppError.js';
import * as vehicleRepo from '../repositories/vehicle.repository.js';

export const getVehicles = async ({ page, limit, brand, category, maxPrice, available, sortBy, order }) => {
  const where = {};
  if (brand) where.brand = { contains: brand };
  if (category) where.category = category;
  if (maxPrice) where.dailyPrice = { lte: maxPrice };
  if (available !== undefined) where.isAvailable = available;

  const orderBy = sortBy ? { [sortBy]: order || 'asc' } : { id: 'asc' };
  const skip = (page - 1) * limit;
  const [data, total] = await Promise.all([
    vehicleRepo.listVehicles({ where, orderBy, skip, take: limit }),
    vehicleRepo.countVehicles(where),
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

export const getVehicle = async (id) => {
  const vehicle = await vehicleRepo.getVehicleById(id);
  if (!vehicle) throw new AppError(404, 'VEHICLE_NOT_FOUND', 'Vehicle not found.');
  return vehicle;
};

export const createVehicle = async (payload) => {
  const vehicle = await vehicleRepo.createVehicle(payload);
  return vehicle;
};

export const updateVehicle = async (id, payload) => {
  const existing = await vehicleRepo.getVehicleById(id);
  if (!existing) throw new AppError(404, 'VEHICLE_NOT_FOUND', 'Vehicle not found.');
  return vehicleRepo.updateVehicle(id, payload);
};

export const deleteVehicle = async (id) => {
  const existing = await vehicleRepo.getVehicleById(id);
  if (!existing) throw new AppError(404, 'VEHICLE_NOT_FOUND', 'Vehicle not found.');
  const active = await vehicleRepo.hasActiveReservation(id);
  if (active) {
    throw new AppError(409, 'VEHICLE_HAS_ACTIVE_RESERVATION', 'This vehicle has PENDING or CONFIRMED reservations and cannot be deleted.', []);
  }
  await vehicleRepo.deleteVehicle(id);
};
