import { Router } from 'express';
import { validateRequest } from '../../middlewares/validation.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { login, logout, refresh, register } from './users.controller.js';
import { loginSchema, registerSchema } from './users.validation.js';

const router = Router();

router.post('/register', validateRequest(registerSchema), asyncHandler(register));
router.post('/login', validateRequest(loginSchema), asyncHandler(login));
// Public: authenticates via the separate refreshToken cookie, not the (possibly expired) accessToken.
router.post('/refresh', asyncHandler(refresh));
router.post('/logout', asyncHandler(logout));

export const authRoutes = router;
