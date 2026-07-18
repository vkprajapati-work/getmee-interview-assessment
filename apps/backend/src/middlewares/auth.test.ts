import { jest } from '@jest/globals';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { UnauthorizedError } from '../errors/app-error.js';
import { signAccessToken } from '../modules/users/jwt.js';
import { authMiddleware } from './auth.js';

const buildReq = (cookieValue?: string): Request =>
  ({
    cookies: cookieValue !== undefined ? { [env.ACCESS_TOKEN_COOKIE_NAME]: cookieValue } : {},
  }) as unknown as Request;

describe('authMiddleware', () => {
  it('calls next with UnauthorizedError when no cookie is present', () => {
    const req = buildReq();
    const next = jest.fn();

    authMiddleware(req, {} as Response, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('calls next with UnauthorizedError for an invalid token', () => {
    const req = buildReq('not-a-valid-jwt');
    const next = jest.fn();

    authMiddleware(req, {} as Response, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it('attaches req.user and calls next with no error for a valid token', () => {
    const token = signAccessToken({ id: 'user-1', role: 'candidate', email: 'a@example.com' });
    const req = buildReq(token);
    const next = jest.fn();

    authMiddleware(req, {} as Response, next as unknown as NextFunction);

    expect(req.user).toEqual({ id: 'user-1', role: 'candidate', email: 'a@example.com' });
    expect(next).toHaveBeenCalledWith();
  });
});
