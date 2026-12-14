import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(8000),
  MONGODB_URI: z
    .string()
    .min(1, 'MONGODB_URI is required')
    .default('mongodb://127.0.0.1:27017/wardroute'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  DEV_SEED_PASSWORD: z.string().optional(),
});

function loadEnv() {
  const raw = { ...process.env };

  // Provide deterministic test-only secrets when running automated Vitest suites
  if (raw.NODE_ENV === 'test') {
    raw.JWT_ACCESS_SECRET =
      raw.JWT_ACCESS_SECRET || 'test-access-secret-key-minimum-32-chars!!';
    raw.JWT_REFRESH_SECRET =
      raw.JWT_REFRESH_SECRET || 'test-refresh-secret-key-minimum-32-chars!';
  }

  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    console.error(
      'Invalid environment configuration:',
      parsed.error.flatten().fieldErrors,
    );
    throw new Error('Environment validation failed.');
  }

  return parsed.data;
}

export const env = loadEnv();
