import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import { assessmentsRoutes } from '../modules/assessments/index.js';
import { healthRoutes } from '../modules/health/index.js';
import { interviewsRoutes } from '../modules/interviews/index.js';
import { resumesRoutes } from '../modules/resumes/index.js';
import { authRoutes, usersRoutes } from '../modules/users/index.js';

export const createApiRouter = (): Router => {
  const router = Router();

  // /health is a liveness probe — never authenticated.
  router.use('/health', healthRoutes);

  // Register/login/logout/refresh are public — mounted before authMiddleware.
  router.use('/auth', authRoutes);

  router.use(authMiddleware);

  // Every route below this line requires a valid accessToken (see docs/PROJECT_CONTEXT.md §8a).
  router.use('/users', usersRoutes);
  router.use('/resumes', resumesRoutes);
  router.use('/interviews', interviewsRoutes);
  router.use('/assessments', assessmentsRoutes);

  return router;
};
