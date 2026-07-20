import type { Request, Response } from 'express';
import { BadRequestError, UnauthorizedError } from '../../shared/errors.js';
import { createSuccessResponse } from '../../shared/api-response.js';
import { ResumesService } from './resumes.service.js';
import type { ResumeIdRouteParams, UpdateResumeProfileInput } from './resumes.validation.js';

const resumesService = new ResumesService();

const requireUserId = (req: Request): string => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user.id;
};

export const createResume = async (req: Request, res: Response): Promise<void> => {
  const userId = requireUserId(req);
  if (!req.file) {
    throw new BadRequestError('A resume file is required');
  }

  const idempotencyKey = req.header('Idempotency-Key') || undefined;
  const resume = await resumesService.createResume(
    userId,
    { originalname: req.file.originalname, buffer: req.file.buffer, size: req.file.size },
    idempotencyKey,
  );
  res.status(201).json(createSuccessResponse(resume));
};

export const getResume = async (req: Request, res: Response): Promise<void> => {
  const userId = requireUserId(req);
  const { id } = req.params as unknown as ResumeIdRouteParams;
  const resume = await resumesService.getById(id, userId);
  res.status(200).json(createSuccessResponse(resume));
};

export const updateResume = async (req: Request, res: Response): Promise<void> => {
  const userId = requireUserId(req);
  const { id } = req.params as unknown as ResumeIdRouteParams;
  const resume = await resumesService.updateProfile(
    id,
    userId,
    req.body as UpdateResumeProfileInput,
  );
  res.status(200).json(createSuccessResponse(resume));
};
