import asyncHandler from '../utils/asyncHandler.js';
import * as vehicleService from '../services/vehicle.service.js';

export const listVehicles = asyncHandler(async (req, res) => {
  const query = req.validated?.query || req.query;
  const result = await vehicleService.getVehicles({
    page: Number(query.page || 1),
    limit: Number(query.limit || 10),
    brand: query.brand,
    category: query.category,
    maxPrice: query.maxPrice ? Number(query.maxPrice) : undefined,
    available: query.available !== undefined ? query.available === 'true' || query.available === true : undefined,
    sortBy: query.sortBy,
    order: query.order,
  });
  res.status(200).json(result);
});

export const getVehicle = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.getVehicle(Number(req.params.id));
  res.status(200).json(vehicle);
});

export const createVehicle = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.createVehicle(req.validated?.body || req.body);
  res.status(201).json(vehicle);
});

export const updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.updateVehicle(Number(req.params.id), req.validated?.body || req.body);
  res.status(200).json(vehicle);
});

export const deleteVehicle = asyncHandler(async (req, res) => {
  await vehicleService.deleteVehicle(Number(req.params.id));
  res.status(204).send();
});
