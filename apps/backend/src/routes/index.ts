import { Router } from 'express';
import { healthRoutes } from '../modules/health/index.js';

export const createApiRouter = (): Router => {
  const router = Router();

  router.use('/health', healthRoutes);

  return router;
};
