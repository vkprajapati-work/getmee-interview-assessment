import type { Express } from 'express';
import { errorHandler } from '../middlewares/error-handler.js';
import { notFoundHandler } from '../middlewares/not-found.js';

export const applyErrorHandlers = (app: Express): void => {
  app.use(notFoundHandler);
  app.use(errorHandler);
};
