import { z } from 'zod';

// Leaf validators, exported individually so schemas/resume-form-schema.ts can
// reuse the exact same per-item rules and messages (it wraps each list item
// as `{ value: string }` purely to satisfy react-hook-form's useFieldArray —
// see that file's doc comment).
export const summarySchema = z
  .string()
  .trim()
  .min(1, 'Summary is required')
  .max(2000, 'Summary is too long');
export const skillSchema = z
  .string()
  .trim()
  .min(1, 'Skill cannot be empty')
  .max(100, 'Skill is too long');
export const experienceEntrySchema = z
  .string()
  .trim()
  .min(1, 'Experience entry cannot be empty')
  .max(500, 'Experience entry is too long');

// Mirrors the backend's updateResumeProfileSchema body shape exactly
// (apps/backend/src/modules/resumes/resumes.validation.ts) — same per-field
// and per-array length limits — except every field is required here rather
// than optional. The review screen always edits (and submits) the whole
// profile at once, so there is no need to diff which fields changed; the
// backend happily accepts a full-shape PATCH body too. This is the wire
// shape used by resumeApi.updateProfile and useUpdateResumeProfile.
export const profileEditSchema = z.object({
  summary: summarySchema,
  skills: z
    .array(skillSchema)
    .min(1, 'Add at least one skill')
    .max(50, 'You can list up to 50 skills'),
  experience: z
    .array(experienceEntrySchema)
    .min(1, 'Add at least one experience entry')
    .max(50, 'You can list up to 50 experience entries'),
});

export type ProfileEditFormValues = z.infer<typeof profileEditSchema>;
