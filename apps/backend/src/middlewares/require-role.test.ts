import { jest } from '@jest/globals';
import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error.js';
import { requireRole } from './require-role.js';

describe('requireRole', () => {
  it('calls next with UnauthorizedError when req.user is missing', () => {
    const middleware = requireRole('admin');
    const next = jest.fn();

    middleware({} as Request, {} as Response, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('calls next with ForbiddenError when the role is not allowed', () => {
    const middleware = requireRole('admin');
    const req = {
      user: { id: '1', role: 'candidate', email: 'a@example.com' },
    } as unknown as Request;
    const next = jest.fn();

    middleware(req, {} as Response, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });

  it('calls next with no error when the role is allowed', () => {
    const middleware = requireRole('admin', 'interviewer');
    const req = {
      user: { id: '1', role: 'interviewer', email: 'a@example.com' },
    } as unknown as Request;
    const next = jest.fn();

    middleware(req, {} as Response, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledWith();
  });
});
