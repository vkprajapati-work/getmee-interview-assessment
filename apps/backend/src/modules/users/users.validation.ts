import { z } from 'zod';
import { objectIdSchema } from '../../shared/validation.js';
import { USER_ROLES } from './users.types.js';

export const userRoleSchema = z.enum(USER_ROLES);

const emailSchema = z.string().trim().toLowerCase().email().max(254);
const passwordSchema = z.string().min(8).max(72);
const nameSchema = z.string().trim().min(1).max(100);

export const registerSchema = {
  body: z.object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
  }),
};

export const loginSchema = {
  body: z.object({
    email: emailSchema,
    password: z.string().min(1),
  }),
};

export const createUserSchema = {
  body: z.object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    role: userRoleSchema,
  }),
};

export const updateUserSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      role: userRoleSchema.optional(),
      isActive: z.boolean().optional(),
    })
    .refine((value) => value.role !== undefined || value.isActive !== undefined, {
      message: 'At least one of role or isActive must be provided',
    }),
};

export const listUsersQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    role: userRoleSchema.optional(),
  }),
};

export type RegisterInput = z.infer<(typeof registerSchema)['body']>;
export type LoginInput = z.infer<(typeof loginSchema)['body']>;
export type CreateUserInput = z.infer<(typeof createUserSchema)['body']>;
export type UpdateUserInput = z.infer<(typeof updateUserSchema)['body']>;
export type UpdateUserRouteParams = z.infer<(typeof updateUserSchema)['params']>;
export type ListUsersQuery = z.infer<(typeof listUsersQuerySchema)['query']>;
