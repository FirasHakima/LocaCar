import { z } from 'zod';

const vehicleCategoryEnum = ['ECONOMY', 'COMPACT', 'SUV', 'LUXURY'];

export const vehicleSchema = {
  body: z.object({
    brand: z.string().min(2).max(100),
    model: z.string().min(2).max(100),
    licensePlate: z.string().min(2).max(20),
    category: z.enum(vehicleCategoryEnum),
    dailyPrice: z.coerce.number().positive(),
    year: z.coerce.number().int().min(1980).max(new Date().getFullYear() + 1),
    isAvailable: z.boolean().optional(),
    agencyId: z.coerce.number().int().positive(),
  }).strict(),
};

export const vehicleQuerySchema = {
  query: z.object({
    brand: z.string().optional(),
    category: z.enum(vehicleCategoryEnum).optional(),
    maxPrice: z.coerce.number().positive().optional(),
    available: z.coerce.boolean().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z.enum(['id', 'brand', 'dailyPrice', 'year', 'createdAt']).optional(),
    order: z.enum(['asc', 'desc']).default('asc'),
  }).passthrough(),
};

export const vehicleIdSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};
