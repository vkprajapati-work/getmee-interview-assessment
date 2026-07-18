import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import { healthRoutes } from '../modules/health/index.js';
import { authRoutes, usersRoutes } from '../modules/users/index.js';

export const createApiRouter = (): Router => {
  const router = Router();

  // /health is a liveness probe — never authenticated.
  router.use('/health', healthRoutes);

  // Register/login/logout are public — mounted before authMiddleware.
  router.use('/auth', authRoutes);

  router.use(authMiddleware);

  // Every route below this line requires a valid accessToken (see docs/PROJECT_CONTEXT.md §8a).
  router.use('/users', usersRoutes);

  return router;
};
