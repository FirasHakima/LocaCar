import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import env from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import agencyRoutes from './routes/agency.routes.js';
import vehicleRoutes from './routes/vehicle.routes.js';
import customerRoutes from './routes/customer.routes.js';
import reservationRoutes from './routes/reservation.routes.js';
import statisticsRoutes from './routes/statistics.routes.js';
import errorHandler from './middlewares/errorHandler.js';
import createAuthRateLimiter from './middlewares/rate-limit.js';

export const createApp = () => {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY || 1);

  if (env.NODE_ENV === 'production') {
    app.use((req, res, next) => {
      const proto = req.get('x-forwarded-proto');
      if (proto && proto !== 'https') {
        return res.redirect(`https://${req.get('host')}${req.originalUrl}`);
      }
      next();
    });
  }

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(express.static(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public')));

  const authRateLimiter = createAuthRateLimiter(env.RATE_LIMIT_WINDOW_MINUTES, env.RATE_LIMIT_MAX_REQUESTS);
  app.use('/api/auth', authRateLimiter);

  const swaggerSpec = swaggerJSDoc({
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'LocaCar API',
        version: '1.0.0',
        description: 'API REST de location de véhicules',
      },
      servers: [{ url: 'http://localhost:4000' }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
    apis: ['./src/routes/*.js', './src/controllers/*.js'],
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.get('/', (req, res) => {
    res.redirect('/api-docs');
  });

  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/agencies', agencyRoutes);
  app.use('/api/vehicles', vehicleRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api/reservations', reservationRoutes);
  app.use('/api/statistics', statisticsRoutes);

  app.use(errorHandler);

  return app;
};

export default createApp;
