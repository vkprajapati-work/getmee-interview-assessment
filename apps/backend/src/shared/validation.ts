import { z } from 'zod';

/** Matches a Mongo ObjectId's hex-string form — use for every `:id` route param. */
export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');
