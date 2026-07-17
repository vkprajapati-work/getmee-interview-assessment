import type { Express } from 'express';
import { createApiRouter } from '../routes/index.js';

export const mountRoutes = (app: Express): void => {
  app.use('/api/v1', createApiRouter());
};
