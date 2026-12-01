import { z } from 'zod';

export const statisticsReservationsQuerySchema = {
  query: z.object({
    year: z.coerce.number().int().min(2000).max(new Date().getFullYear() + 1).optional(),
  }).passthrough(),
};
