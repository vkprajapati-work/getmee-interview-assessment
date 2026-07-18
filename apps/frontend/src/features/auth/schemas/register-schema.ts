import { z } from 'zod';

// Mirrors the backend's registerSchema (apps/backend/src/modules/users/users.validation.ts)
// exactly, so client-side validation never disagrees with the server.
export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password is too long'),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
