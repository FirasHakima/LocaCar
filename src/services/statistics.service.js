import * as statisticsRepo from '../repositories/statistics.repository.js';

export const getGeneralStats = async () => statisticsRepo.fetchGeneralStats();

export const getReservationStats = async (year) => statisticsRepo.fetchYearlyReservations(year);
