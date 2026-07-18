import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env.js';
import type { AuthenticatedUser, UserRole } from './users.types.js';
import { USER_ROLES } from './users.types.js';

const isUserRole = (value: unknown): value is UserRole =>
  typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);

export const signAccessToken = (user: AuthenticatedUser): string => {
  const options: SignOptions = {
    expiresIn: env.ACCESS_TOKEN_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
  };
  return jwt.sign(user, env.JWT_SECRET, options);
};

export const verifyAccessToken = (token: string): AuthenticatedUser => {
  const decoded = jwt.verify(token, env.JWT_SECRET);

  if (typeof decoded !== 'object' || decoded === null) {
    throw new Error('Invalid token payload');
  }

  const { id, role, email } = decoded as Record<string, unknown>;
  if (typeof id !== 'string' || typeof email !== 'string' || !isUserRole(role)) {
    throw new Error('Invalid token payload');
  }

  return { id, role, email };
};
