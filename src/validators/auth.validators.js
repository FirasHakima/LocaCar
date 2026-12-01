import { z } from 'zod';

export const registerSchema = {
  body: z.object({
    name: z.string().min(2).max(120),
    email: z.string().email(),
    password: z.string().min(8),
  }).strict(),
};

export const loginSchema = {
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
  }).strict(),
};

export const refreshSchema = {
  body: z.object({}).passthrough(),
};
