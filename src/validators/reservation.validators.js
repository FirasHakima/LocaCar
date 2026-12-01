import { z } from 'zod';

export const reservationSchema = {
  body: z.object({
    customerId: z.coerce.number().int().positive().optional(),
    vehicleId: z.coerce.number().int().positive(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
  }).refine((data) => data.endDate > data.startDate, {
    message: 'endDate must be after startDate',
    path: ['endDate'],
  }).refine((data) => data.startDate >= new Date(new Date().toISOString().slice(0, 10)), {
    message: 'startDate cannot be in the past',
    path: ['startDate'],
  })
};

export const reservationQuerySchema = {
  query: z.object({
    customerId: z.coerce.number().int().positive().optional(),
    vehicleId: z.coerce.number().int().positive().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    status: z.string().optional(),
  }).passthrough(),
};

export const reservationIdSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};

export const recentReservationQuerySchema = {
  query: z.object({
    limit: z.coerce.number().int().min(1).max(50).default(5),
  }).passthrough(),
};
