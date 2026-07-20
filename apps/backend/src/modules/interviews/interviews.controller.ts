import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../shared/errors.js';
import { createSuccessResponse } from '../../shared/api-response.js';
import { InterviewsService } from './interviews.service.js';
import type {
  CreateInterviewInput,
  InterviewIdRouteParams,
  SaveAnswerInput,
} from './interviews.validation.js';

const interviewsService = new InterviewsService();

const requireUserId = (req: Request): string => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user.id;
};

export const createInterview = async (req: Request, res: Response): Promise<void> => {
  const userId = requireUserId(req);
  const idempotencyKey = req.header('Idempotency-Key') || undefined;
  const interview = await interviewsService.createInterview(
    userId,
    req.body as CreateInterviewInput,
    idempotencyKey,
  );
  res.status(201).json(createSuccessResponse(interview));
};

export const getInterview = async (req: Request, res: Response): Promise<void> => {
  const userId = requireUserId(req);
  const { id } = req.params as unknown as InterviewIdRouteParams;
  const interview = await interviewsService.getById(id, userId);
  res.status(200).json(createSuccessResponse(interview));
};

export const saveAnswer = async (req: Request, res: Response): Promise<void> => {
  const userId = requireUserId(req);
  const { id } = req.params as unknown as InterviewIdRouteParams;
  const { questionId, text } = req.body as SaveAnswerInput;
  const interview = await interviewsService.saveAnswer(id, userId, questionId, text);
  res.status(200).json(createSuccessResponse(interview));
};

export const completeInterview = async (req: Request, res: Response): Promise<void> => {
  const userId = requireUserId(req);
  const { id } = req.params as unknown as InterviewIdRouteParams;
  const assessment = await interviewsService.complete(id, userId);
  res.status(200).json(createSuccessResponse(assessment));
};
