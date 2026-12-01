import AppError from '../utils/AppError.js';
import * as agencyRepo from '../repositories/agency.repository.js';

export const getAgencies = async ({ page, limit }) => {
  const result = await agencyRepo.listAgencies({ page, limit });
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

export const getAgency = async (id) => {
  const agency = await agencyRepo.getAgencyById(id);
  if (!agency) throw new AppError(404, 'AGENCY_NOT_FOUND', 'Agency not found.');
  return agency;
};

export const createAgency = async (payload) => agencyRepo.createAgency(payload);

export const updateAgency = async (id, payload) => {
  const agency = await agencyRepo.getAgencyById(id);
  if (!agency) throw new AppError(404, 'AGENCY_NOT_FOUND', 'Agency not found.');
  return agencyRepo.updateAgency(id, payload);
};

export const deleteAgency = async (id) => {
  const agency = await agencyRepo.getAgencyById(id);
  if (!agency) throw new AppError(404, 'AGENCY_NOT_FOUND', 'Agency not found.');
  const vehicleCount = await agencyRepo.countVehiclesByAgency(id);
  if (vehicleCount > 0) {
    throw new AppError(409, 'AGENCY_HAS_VEHICLES', 'This agency still has vehicles and cannot be deleted.', []);
  }
  await agencyRepo.deleteAgency(id);
};
