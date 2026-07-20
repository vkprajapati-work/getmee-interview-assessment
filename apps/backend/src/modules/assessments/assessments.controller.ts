import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../shared/errors.js';
import { createPaginatedResponse, createSuccessResponse } from '../../shared/api-response.js';
import { AssessmentsService } from './assessments.service.js';
import type { AssessmentIdRouteParams, ListAssessmentsQuery } from './assessments.validation.js';

const assessmentsService = new AssessmentsService();

const requireUserId = (req: Request): string => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user.id;
};

export const getAssessment = async (req: Request, res: Response): Promise<void> => {
  const userId = requireUserId(req);
  const { id } = req.params as unknown as AssessmentIdRouteParams;
  const assessment = await assessmentsService.getById(id, userId);
  res.status(200).json(createSuccessResponse(assessment));
};

export const listAssessments = async (req: Request, res: Response): Promise<void> => {
  const userId = requireUserId(req);
  const { page, limit } = req.query as unknown as ListAssessmentsQuery;
  const { items, total } = await assessmentsService.list(userId, page, limit);
  res
    .status(200)
    .json(
      createPaginatedResponse(items, { page, limit, total, totalPages: Math.ceil(total / limit) }),
    );
};
