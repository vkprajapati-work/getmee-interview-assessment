import { Router } from 'express';
import { requireRole } from '../../middlewares/require-role.js';
import { validateRequest } from '../../middlewares/validation.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { getAssessment, listAssessments } from './assessments.controller.js';
import { assessmentIdParamsSchema, listAssessmentsQuerySchema } from './assessments.validation.js';

const router = Router();

// Candidate-only, scoped to the caller's own assessments. See docs/PROJECT_CONTEXT.md §8a.
router.use(requireRole('candidate'));

router.get('/', validateRequest(listAssessmentsQuerySchema), asyncHandler(listAssessments));
router.get('/:id', validateRequest(assessmentIdParamsSchema), asyncHandler(getAssessment));

export const assessmentsRoutes = router;
