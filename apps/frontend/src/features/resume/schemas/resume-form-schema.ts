import { z } from 'zod';
import { experienceEntrySchema, skillSchema, summarySchema } from './profile-edit-schema';

/**
 * react-hook-form's `useFieldArray` only supports arrays of objects, not
 * arrays of primitives — its `FieldArrayPath` type explicitly excludes plain
 * `string[]` fields, so `profileEditSchema`'s `skills`/`experience` shape
 * can't be used with `useFieldArray` directly. This schema wraps each entry
 * as `{ value: string }` purely to satisfy that constraint, reusing
 * `profile-edit-schema.ts`'s exact leaf validators (single source of truth
 * for what makes a skill/experience/summary valid) and only adding the
 * object wrapper and array-level min/max.
 *
 * ResumeProfileForm is the only consumer: it renders against this shape via
 * useFieldArray, then unwraps back to `ProfileEditFormValues`'s flat
 * `string[]` shape before calling the API — see its onSubmit.
 */
export const resumeFormSchema = z.object({
  summary: summarySchema,
  skills: z
    .array(z.object({ value: skillSchema }))
    .min(1, 'Add at least one skill')
    .max(50, 'You can list up to 50 skills'),
  experience: z
    .array(z.object({ value: experienceEntrySchema }))
    .min(1, 'Add at least one experience entry')
    .max(50, 'You can list up to 50 experience entries'),
});

export type ResumeFormValues = z.infer<typeof resumeFormSchema>;
