import type { CookieOptions, Request, Response } from 'express';
import { env } from '../../config/env.js';
import { UnauthorizedError } from '../../shared/errors.js';
import { createPaginatedResponse, createSuccessResponse } from '../../shared/api-response.js';
import { UsersService } from './users.service.js';
import type {
  CreateUserInput,
  ListUsersQuery,
  LoginInput,
  RegisterInput,
  UpdateUserInput,
  UpdateUserRouteParams,
} from './users.validation.js';

const usersService = new UsersService();

const BASE_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAME_SITE,
};

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

const setAuthCookies = (res: Response, { accessToken, refreshToken }: TokenPair): void => {
  res.cookie(env.ACCESS_TOKEN_COOKIE_NAME, accessToken, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: env.ACCESS_TOKEN_COOKIE_MAX_AGE,
  });
  res.cookie(env.REFRESH_TOKEN_COOKIE_NAME, refreshToken, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: env.REFRESH_TOKEN_COOKIE_MAX_AGE,
  });
};

const clearAuthCookies = (res: Response): void => {
  res.clearCookie(env.ACCESS_TOKEN_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.clearCookie(env.REFRESH_TOKEN_COOKIE_NAME, BASE_COOKIE_OPTIONS);
};

const readRefreshTokenCookie = (req: Request): string | undefined => {
  const value: unknown = req.cookies?.[env.REFRESH_TOKEN_COOKIE_NAME];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
};

export const register = async (req: Request, res: Response): Promise<void> => {
  const { user, accessToken, refreshToken } = await usersService.register(
    req.body as RegisterInput,
  );
  setAuthCookies(res, { accessToken, refreshToken });
  res.status(201).json(createSuccessResponse(user));
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { user, accessToken, refreshToken } = await usersService.login(req.body as LoginInput);
  setAuthCookies(res, { accessToken, refreshToken });
  res.status(200).json(createSuccessResponse(user));
};

/**
 * Exchanges the refresh-token cookie for a new access+refresh pair. The frontend calls this
 * exactly once, transparently, whenever a request comes back 401 — see lib/api-client.ts.
 */
export const refresh = async (req: Request, res: Response): Promise<void> => {
  const rawRefreshToken = readRefreshTokenCookie(req);
  if (!rawRefreshToken) {
    throw new UnauthorizedError('No refresh token provided');
  }

  const { user, accessToken, refreshToken } = await usersService.refreshSession(rawRefreshToken);
  setAuthCookies(res, { accessToken, refreshToken });
  res.status(200).json(createSuccessResponse(user));
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  await usersService.logout(readRefreshTokenCookie(req));
  clearAuthCookies(res);
  res.status(200).json(createSuccessResponse({ loggedOut: true }));
};

export const me = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const user = await usersService.getById(req.user.id);
  res.status(200).json(createSuccessResponse(user));
};

export const createUser = async (req: Request, res: Response): Promise<void> => {
  const user = await usersService.createUser(req.body as CreateUserInput);
  res.status(201).json(createSuccessResponse(user));
};

export const listUsers = async (req: Request, res: Response): Promise<void> => {
  const { page, limit, role } = req.query as unknown as ListUsersQuery;
  const { items, total } = await usersService.listUsers({
    page,
    limit,
    ...(role !== undefined ? { role } : {}),
  });
  res
    .status(200)
    .json(
      createPaginatedResponse(items, { page, limit, total, totalPages: Math.ceil(total / limit) }),
    );
};

export const updateUser = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params as unknown as UpdateUserRouteParams;
  const user = await usersService.updateUser(id, req.body as UpdateUserInput);
  res.status(200).json(createSuccessResponse(user));
};
