import asyncHandler from '../utils/asyncHandler.js';
import * as agencyService from '../services/agency.service.js';

export const listAgencies = asyncHandler(async (req, res) => {
  const { page, limit } = req.validated?.query || req.query;
  const result = await agencyService.getAgencies({ page: Number(page || 1), limit: Number(limit || 10) });
  res.status(200).json(result);
});

export const getAgency = asyncHandler(async (req, res) => {
  const agency = await agencyService.getAgency(Number(req.params.id));
  res.status(200).json(agency);
});

export const createAgency = asyncHandler(async (req, res) => {
  const agency = await agencyService.createAgency(req.validated?.body || req.body);
  res.status(201).json(agency);
});

export const updateAgency = asyncHandler(async (req, res) => {
  const agency = await agencyService.updateAgency(Number(req.params.id), req.validated?.body || req.body);
  res.status(200).json(agency);
});

export const deleteAgency = asyncHandler(async (req, res) => {
  await agencyService.deleteAgency(Number(req.params.id));
  res.status(204).send();
});
