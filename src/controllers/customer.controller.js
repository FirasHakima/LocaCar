import asyncHandler from '../utils/asyncHandler.js';
import * as customerService from '../services/customer.service.js';

export const listCustomers = asyncHandler(async (req, res) => {
  const query = req.validated?.query || req.query;
  const result = await customerService.listCustomers({
    page: Number(query.page || 1),
    limit: Number(query.limit || 10),
  });
  res.status(200).json(result);
});

export const getCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.getCustomer(Number(req.params.id), req.user);
  res.status(200).json(customer);
});

export const createCustomer = asyncHandler(async (req, res) => {
  const payload = req.validated?.body || req.body;
  const customer = await customerService.createCustomer(payload, req.user.id);
  res.status(201).json(customer);
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.updateCustomer(Number(req.params.id), req.validated?.body || req.body, req.user);
  res.status(200).json(customer);
});

export const deleteCustomer = asyncHandler(async (req, res) => {
  await customerService.deleteCustomer(Number(req.params.id));
  res.status(204).send();
});
