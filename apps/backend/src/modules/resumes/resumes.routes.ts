import { Router } from 'express';
import multer from 'multer';
import { env } from '../../config/env.js';
import { requireRole } from '../../middlewares/require-role.js';
import { validateRequest } from '../../middlewares/validation.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { createResume, getResume, updateResume } from './resumes.controller.js';
import { resumeIdParamsSchema, updateResumeProfileSchema } from './resumes.validation.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_SIZE_BYTES, files: 1 },
});

const router = Router();

// Practising is a candidate-only activity — see docs/PROJECT_CONTEXT.md §8a.
router.use(requireRole('candidate'));

router.post('/', upload.single('resume'), asyncHandler(createResume));
router.get('/:id', validateRequest(resumeIdParamsSchema), asyncHandler(getResume));
router.patch('/:id', validateRequest(updateResumeProfileSchema), asyncHandler(updateResume));

export const resumesRoutes = router;
