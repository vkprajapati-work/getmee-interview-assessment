import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const DEFAULT_JWT_SECRET = 'dev-only-insecure-secret-change-me';

const optionalString = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1)
    .default('mongodb://localhost:27017/getmee-interview-assessment'),
  CLIENT_URL: optionalString(
    z
      .string()
      .trim()
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      )
      .pipe(z.array(z.string().url()).min(1)),
  ),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  RATE_LIMIT_WINDOW_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  REQUEST_BODY_SIZE_LIMIT: z.string().trim().min(1).default('10mb'),
  MAX_UPLOAD_SIZE_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(5 * 1024 * 1024),
  LOCAL_STORAGE_ROOT: z.string().trim().min(1).default('uploads'),
  JWT_SECRET: z.string().trim().min(10).default(DEFAULT_JWT_SECRET),
  ACCESS_TOKEN_EXPIRES_IN: z.string().trim().min(1).default('15m'),
  ACCESS_TOKEN_COOKIE_NAME: z.string().trim().min(1).default('accessToken'),
  ACCESS_TOKEN_COOKIE_MAX_AGE: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 60 * 1000),
  REFRESH_TOKEN_COOKIE_NAME: z.string().trim().min(1).default('refreshToken'),
  REFRESH_TOKEN_COOKIE_MAX_AGE: z.coerce
    .number()
    .int()
    .positive()
    .default(30 * 24 * 60 * 60 * 1000),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((value) => value?.trim().toLowerCase() === 'true'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  AI_PROVIDER: z.enum(['mock', 'gemini']).default('mock'),
  GEMINI_API_KEY: optionalString(z.string().trim().min(1)),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-2.0-flash'),
  SEED_ADMIN_NAME: z.string().trim().min(1).default('Demo Admin'),
  SEED_ADMIN_EMAIL: z.string().trim().toLowerCase().email().default('admin@example.com'),
  SEED_ADMIN_PASSWORD: z.string().min(8).default('ChangeMe123!'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join(', ');
  throw new Error(`Invalid environment configuration: ${issues}`);
}

if (parsedEnv.data.NODE_ENV === 'production' && parsedEnv.data.JWT_SECRET === DEFAULT_JWT_SECRET) {
  throw new Error('JWT_SECRET must be set to a real secret in production');
}

export const env = parsedEnv.data;
