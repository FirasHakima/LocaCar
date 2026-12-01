import AppError from '../utils/AppError.js';

const prismaErrorMap = {
  P2002: { status: 409, code: 'CONFLICT', message: 'A record with the same value already exists.' },
  P2025: { status: 404, code: 'NOT_FOUND', message: 'The requested record was not found.' },
  P2003: { status: 409, code: 'FOREIGN_KEY_CONFLICT', message: 'The referenced record does not exist or is invalid.' },
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
  }

  if (err?.name === 'PrismaClientKnownRequestError' && prismaErrorMap[err.code]) {
    const mapped = prismaErrorMap[err.code];
    return res.status(mapped.status).json({
      error: {
        code: mapped.code,
        message: mapped.message,
        details: [],
      },
    });
  }

  const status = err?.status || 500;
  const code = err?.code || 'INTERNAL_ERROR';
  const message = process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : (err?.message || 'Internal server error');

  return res.status(status).json({
    error: {
      code,
      message,
      details: [],
    },
  });
};

export default errorHandler;
