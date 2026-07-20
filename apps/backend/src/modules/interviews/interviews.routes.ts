import { Router } from 'express';
import { requireRole } from '../../middlewares/require-role.js';
import { validateRequest } from '../../middlewares/validation.js';
import { asyncHandler } from '../../utils/async-handler.js';
import {
  completeInterview,
  createInterview,
  getInterview,
  saveAnswer,
} from './interviews.controller.js';
import {
  createInterviewSchema,
  interviewIdParamsSchema,
  saveAnswerSchema,
} from './interviews.validation.js';

const router = Router();

// Practising is a candidate-only activity — see docs/PROJECT_CONTEXT.md §8a.
router.use(requireRole('candidate'));

router.post('/', validateRequest(createInterviewSchema), asyncHandler(createInterview));
router.get('/:id', validateRequest(interviewIdParamsSchema), asyncHandler(getInterview));
router.post('/:id/answers', validateRequest(saveAnswerSchema), asyncHandler(saveAnswer));
router.post(
  '/:id/complete',
  validateRequest(interviewIdParamsSchema),
  asyncHandler(completeInterview),
);

export const interviewsRoutes = router;
