import rateLimit from 'express-rate-limit';

export const createAuthRateLimiter = (windowMinutes, maxRequests) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please try again later.',
          details: [],
        },
      });
    },
    skipSuccessfulRequests: true,
  });

export default createAuthRateLimiter;
