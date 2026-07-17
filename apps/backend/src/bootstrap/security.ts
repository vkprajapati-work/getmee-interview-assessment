import compression from 'compression';
import cors from 'cors';
import type { Express } from 'express';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import helmet from 'helmet';
import hpp from 'hpp';
import { env } from '../config/env.js';
import { RateLimitError } from '../errors/app-error.js';

export const applySecurityMiddleware = (app: Express): void => {
  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL ?? true,
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(hpp());
  app.use(mongoSanitize());
  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
      handler: (_req, _res, next) => next(new RateLimitError()),
    }),
  );
};
