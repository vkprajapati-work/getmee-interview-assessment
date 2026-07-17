import type { Express } from 'express';
import { requestLogger } from '../middlewares/request-logger.js';
import { applyErrorHandlers } from './error-handlers.js';
import { applyParsers } from './parsers.js';
import { mountRoutes } from './routes.js';
import { applySecurityMiddleware } from './security.js';

export const configureApp = (app: Express): void => {
  applySecurityMiddleware(app);
  applyParsers(app);
  app.use(requestLogger);
  mountRoutes(app);
  applyErrorHandlers(app);
};
