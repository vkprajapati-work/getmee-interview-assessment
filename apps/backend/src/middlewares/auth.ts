import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { UnauthorizedError } from '../errors/app-error.js';
import { verifyAccessToken } from '../modules/users/jwt.js';

export const authMiddleware = (req: Request, _res: Response, next: NextFunction): void => {
  const token: unknown = req.cookies?.[env.ACCESS_TOKEN_COOKIE_NAME];

  if (typeof token !== 'string' || token.length === 0) {
    next(new UnauthorizedError());
    return;
  }

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired session'));
  }
};
