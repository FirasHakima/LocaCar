import prisma from '../database/prisma.js';
import AppError from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';

const auth = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : null;

    if (!token) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (error) {
      return next(new AppError(401, 'INVALID_TOKEN', 'Token is invalid or expired.'));
    }

    const user = await prisma.user.findUnique({
      where: { id: Number(payload.sub) },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return next(new AppError(401, 'INVALID_TOKEN', 'User no longer exists.'));
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export default auth;
