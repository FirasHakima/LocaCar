import prisma from '../database/prisma.js';

export const findUserByEmail = (email, db = prisma) =>
  db.user.findUnique({ where: { email } });

export const findUserById = (id, db = prisma) =>
  db.user.findUnique({ where: { id } });

export const createUser = (data, db = prisma) =>
  db.user.create({ data });

export const createRefreshToken = (tokenData, db = prisma) =>
  db.refreshToken.create({ data: tokenData });

export const findRefreshTokenByHash = (tokenHash, db = prisma) =>
  db.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

export const revokeRefreshToken = (id, db = prisma) =>
  db.refreshToken.update({
    where: { id },
    data: { revokedAt: new Date() },
  });

export const revokeAllUserRefreshTokens = (userId, db = prisma) =>
  db.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });

export const deleteRefreshTokenByTokenHash = (tokenHash, db = prisma) =>
  db.refreshToken.delete({ where: { tokenHash } }).catch(() => null);
