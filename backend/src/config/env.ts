import dotenv from 'dotenv';
import { z } from 'zod';

// Tests fully control their environment (and must never touch a real database).
if (process.env.NODE_ENV !== 'test') {
  dotenv.config();
}

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().url().optional(),
  DIRECT_URL: z.string().url().optional(),
  /** `auto` (default) uses Supabase when DATABASE_URL is set, otherwise in-memory. */
  DATA_STORE: z.enum(['auto', 'memory', 'supabase']).default('auto'),
  JWT_SECRET: z.string().min(16).default('insecure-development-secret-change-me'),
  JWT_EXPIRES_IN: z.string().default('24h'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
  throw new Error(`Invalid environment configuration -> ${details}`);
}

export const env = parsed.data;
