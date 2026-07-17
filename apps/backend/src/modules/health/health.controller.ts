import type { Request, Response } from 'express';
import { createSuccessResponse } from '../../shared/api-response.js';
import { HealthService } from './health.service.js';

const healthService = new HealthService();

export const getHealth = (_req: Request, res: Response): void => {
  res.status(200).json(createSuccessResponse(healthService.getStatus()));
};
