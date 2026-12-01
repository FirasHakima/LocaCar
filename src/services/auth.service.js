import { hashPassword, verifyPassword } from '../utils/password.js';
import { generateAccessToken } from '../utils/jwt.js';
import { generateRefreshToken, hashRefreshToken } from '../utils/refresh-token.js';
import AppError from '../utils/AppError.js';
import * as authRepo from '../repositories/auth.repository.js';
import env from '../config/env.js';

export const registerUser = async ({ name, email, password }) => {
  const existingUser = await authRepo.findUserByEmail(email);
  if (existingUser) {
    throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'A user with this email already exists.', [{ field: 'email' }]);
  }

  const passwordHash = await hashPassword(password);
  const user = await authRepo.createUser({ name, email, passwordHash, role: 'CLIENT' });
  const { passwordHash: _, ...safeUser } = user;
  return safeUser;
};

export const loginUser = async ({ email, password }, res) => {
  const user = await authRepo.findUserByEmail(email);
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.', []);
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.', []);
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

  await authRepo.createRefreshToken({
    tokenHash: refreshTokenHash,
    userId: user.id,
    expiresAt,
  });

  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  };

  res.cookie('refreshToken', refreshToken, cookieOptions);

  const { passwordHash: _, ...safeUser } = user;
  return { accessToken, user: safeUser };
};

export const refreshUserSession = async (cookieToken, res) => {
  if (!cookieToken) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is missing.', []);
  }

  const tokenHash = hashRefreshToken(cookieToken);
  const storedToken = await authRepo.findRefreshTokenByHash(tokenHash);
  if (!storedToken || storedToken.revokedAt || storedToken.expiresAt < new Date()) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired.', []);
  }

  const user = await authRepo.findUserById(storedToken.userId);
  if (!user) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'User not found.', []);
  }

  await authRepo.revokeRefreshToken(storedToken.id);

  const newRefreshToken = generateRefreshToken();
  const newRefreshTokenHash = hashRefreshToken(newRefreshToken);
  await authRepo.createRefreshToken({
    tokenHash: newRefreshTokenHash,
    userId: user.id,
    expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000),
  });

  const accessToken = generateAccessToken(user);
  res.cookie('refreshToken', newRefreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  });

  return { accessToken };
};

export const logoutUser = async (cookieToken, res) => {
  if (cookieToken) {
    const tokenHash = hashRefreshToken(cookieToken);
    const token = await authRepo.findRefreshTokenByHash(tokenHash);
    if (token) {
      await authRepo.revokeRefreshToken(token.id);
    }
  }

  res.clearCookie('refreshToken', { path: '/api/auth', sameSite: 'lax', secure: env.NODE_ENV === 'production' });
};

export const logoutAllUser = async (userId, res) => {
  await authRepo.revokeAllUserRefreshTokens(userId);
  res.clearCookie('refreshToken', { path: '/api/auth', sameSite: 'lax', secure: env.NODE_ENV === 'production' });
};

export const getMe = async (userId) => {
  const user = await authRepo.findUserById(userId);
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  const { passwordHash: _, ...safeUser } = user;
  return safeUser;
};
