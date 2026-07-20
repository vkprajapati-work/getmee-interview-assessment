import { ZodError } from 'zod';
import mongoose from 'mongoose';
import multer from 'multer';
import { env } from '../config/env.js';
import {
  AppError,
  BadRequestError,
  ConflictError,
  PayloadTooLargeError,
  ValidationError,
} from './app-error.js';

interface MappedError {
  statusCode: number;
  error: AppError;
}

const zodErrorToValidationError = (error: ZodError): ValidationError =>
  new ValidationError(
    'Validation failed',
    error.issues.map((issue) => ({
      field: issue.path.join('.') || '(root)',
      message: issue.message,
    })),
  );

const isMongoDuplicateKeyError = (error: unknown): error is { code: number } =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  (error as { code: unknown }).code === 11000;

export const mapErrorToHttpResponse = (error: unknown): MappedError => {
  if (error instanceof AppError) {
    return { statusCode: error.statusCode, error };
  }

  if (error instanceof ZodError) {
    const mapped = zodErrorToValidationError(error);
    return { statusCode: mapped.statusCode, error: mapped };
  }

  if (error instanceof mongoose.Error.CastError) {
    const mapped = new BadRequestError(`Invalid ${error.path}: ${String(error.value)}`);
    return { statusCode: mapped.statusCode, error: mapped };
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const mapped = new ValidationError(
      'Validation failed',
      Object.values(error.errors).map((fieldError) => ({
        field: fieldError.path,
        message: fieldError.message,
      })),
    );
    return { statusCode: mapped.statusCode, error: mapped };
  }

  if (isMongoDuplicateKeyError(error)) {
    const mapped = new ConflictError('A record with these details already exists');
    return { statusCode: mapped.statusCode, error: mapped };
  }

  if (error instanceof multer.MulterError) {
    const mapped =
      error.code === 'LIMIT_FILE_SIZE'
        ? new PayloadTooLargeError('File exceeds the maximum upload size')
        : new BadRequestError(`Upload error: ${error.message}`);
    return { statusCode: mapped.statusCode, error: mapped };
  }

  const message =
    env.NODE_ENV !== 'production' && error instanceof Error
      ? error.message
      : 'Internal server error';
  const mapped = new AppError(message, 500, 'INTERNAL_ERROR', [], false);
  if (error instanceof Error && error.stack) {
    mapped.stack = error.stack;
  }
  return { statusCode: mapped.statusCode, error: mapped };
};
