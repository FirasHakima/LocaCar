import asyncHandler from '../utils/asyncHandler.js';
import * as statisticsService from '../services/statistics.service.js';

export const generalStats = asyncHandler(async (req, res) => {
  const stats = await statisticsService.getGeneralStats();
  res.status(200).json(stats);
});

export const yearlyReservations = asyncHandler(async (req, res) => {
  const year = Number(req.validated?.query?.year || new Date().getFullYear());
  const stats = await statisticsService.getReservationStats(year);
  res.status(200).json(stats);
});
