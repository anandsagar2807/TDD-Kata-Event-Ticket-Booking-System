import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

let client: PrismaClient | undefined;

/** Lazily creates the Prisma client so the app can boot (and tests run) without a DB. */
export function getPrismaClient(): PrismaClient {
  if (!client) {
    if (!env.DATABASE_URL) {
      throw new Error('DATABASE_URL is not configured. Add your Supabase connection string to backend/.env');
    }
    client = new PrismaClient({
      datasources: { db: { url: env.DATABASE_URL } },
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return client;
}
