import type { ErrorRequestHandler } from 'express';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { mapErrorToHttpResponse } from '../errors/error-mapper.js';
import { createErrorResponse } from '../shared/api-response.js';

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const { statusCode, error: normalizedError } = mapErrorToHttpResponse(error);
  const requestContext = { requestId: req.id, method: req.method, path: req.originalUrl };

  if (normalizedError.isOperational) {
    logger.warn('application error', {
      ...requestContext,
      statusCode,
      code: normalizedError.code,
      message: normalizedError.message,
    });
  } else {
    logger.error('unhandled application error', {
      ...requestContext,
      statusCode,
      code: normalizedError.code,
      message: normalizedError.message,
      stack: env.NODE_ENV !== 'production' ? normalizedError.stack : undefined,
    });
  }

  const response = createErrorResponse(
    normalizedError.message,
    normalizedError.code,
    normalizedError.details,
  );
  res.status(statusCode).json(response);
};
