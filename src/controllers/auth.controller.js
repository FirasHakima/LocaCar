import asyncHandler from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const user = await authService.registerUser(req.validated?.body || req.body);
  res.status(201).json(user);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.validated?.body || req.body, res);
  res.status(200).json(result);
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  const result = await authService.refreshUserSession(token, res);
  res.status(200).json(result);
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  await authService.logoutUser(token, res);
  res.status(204).send();
});

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAllUser(req.user.id, res);
  res.status(204).send();
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  res.status(200).json(user);
});
