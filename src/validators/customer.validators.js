import { z } from 'zod';

export const customerSchema = {
  body: z.object({
    firstName: z.string().min(2).max(80),
    lastName: z.string().min(2).max(80),
    email: z.string().email(),
    phone: z.string().min(5).max(30),
    driverLicenseNumber: z.string().min(5).max(60),
  }).strict(),
};

export const customerQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  }).passthrough(),
};

export const customerIdSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};
