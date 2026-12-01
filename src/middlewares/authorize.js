import AppError from '../utils/AppError.js';

const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
  }

  if (!roles.includes(req.user.role)) {
    return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to access this resource.'));
  }

  next();
};

export default authorize;
