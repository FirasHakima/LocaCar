import asyncHandler from '../utils/asyncHandler.js';
import * as reservationService from '../services/reservation.service.js';

export const listReservations = asyncHandler(async (req, res) => {
  const query = req.validated?.query || req.query;
  const result = await reservationService.getReservations({
    page: Number(query.page || 1),
    limit: Number(query.limit || 10),
    customerId: query.customerId,
    vehicleId: query.vehicleId,
    status: query.status,
  }, req.user);
  res.status(200).json(result);
});

export const getReservation = asyncHandler(async (req, res) => {
  const reservation = await reservationService.getReservationById(Number(req.params.id), req.user);
  res.status(200).json(reservation);
});

export const createReservation = asyncHandler(async (req, res) => {
  const reservation = await reservationService.createReservation(req.validated?.body || req.body, req.user);
  res.status(201).json(reservation);
});

export const cancelReservation = asyncHandler(async (req, res) => {
  const reservation = await reservationService.cancelReservation(Number(req.params.id), req.user);
  res.status(200).json(reservation);
});

export const confirmReservation = asyncHandler(async (req, res) => {
  const reservation = await reservationService.confirmReservation(Number(req.params.id));
  res.status(200).json(reservation);
});

export const completeReservation = asyncHandler(async (req, res) => {
  const reservation = await reservationService.completeReservation(Number(req.params.id));
  res.status(200).json(reservation);
});

export const recentReservations = asyncHandler(async (req, res) => {
  const query = req.validated?.query || req.query;
  const limit = Number(query.limit || 5);
  const data = await reservationService.getRecentReservations(limit);
  res.status(200).json(data);
});
