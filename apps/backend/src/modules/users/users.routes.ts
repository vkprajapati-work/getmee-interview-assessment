import { Router } from 'express';
import { requireRole } from '../../middlewares/require-role.js';
import { validateRequest } from '../../middlewares/validation.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { createUser, listUsers, me, updateUser } from './users.controller.js';
import { createUserSchema, listUsersQuerySchema, updateUserSchema } from './users.validation.js';

const router = Router();

// Mounted after authMiddleware (see routes/index.ts) — req.user is always set here.
router.get('/me', asyncHandler(me));
router.get(
  '/',
  requireRole('admin'),
  validateRequest(listUsersQuerySchema),
  asyncHandler(listUsers),
);
router.post('/', requireRole('admin'), validateRequest(createUserSchema), asyncHandler(createUser));
router.patch(
  '/:id',
  requireRole('admin'),
  validateRequest(updateUserSchema),
  asyncHandler(updateUser),
);

export const usersRoutes = router;
