import { PrismaClient } from '@prisma/client';
import env from '../config/env.js';

const databaseUrl = env.NODE_ENV === 'test' ? env.DATABASE_URL_TEST : env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL_TEST is required when NODE_ENV is test');
}

const prisma = globalThis.__prisma ?? new PrismaClient({
  datasources: { db: { url: databaseUrl } },
});

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = prisma;
}

export default prisma;
