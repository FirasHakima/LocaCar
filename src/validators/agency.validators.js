import { z } from 'zod';

export const agencySchema = {
  body: z.object({
    name: z.string().min(2).max(120),
    address: z.string().min(3).max(255),
    city: z.string().min(2).max(100),
    phone: z.string().min(5).max(30),
    email: z.string().email(),
  }).strict(),
};

export const agencyQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().optional(),
  }).passthrough(),
};

export const agencyIdSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};
