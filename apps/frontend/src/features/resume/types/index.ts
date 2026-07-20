export interface ResumeProfile {
  summary: string;
  skills: string[];
  experience: string[];
}

export interface PublicResume {
  id: string;
  userId: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  profile: ResumeProfile;
  createdAt: string;
}

/**
 * Body shape for `PATCH /resumes/:id`. Every field is optional at the wire
 * level (the backend requires at least one of the three), but this
 * feature's single review form always fills in and submits all three — see
 * schemas/profile-edit-schema.ts.
 */
export interface UpdateResumeProfileInput {
  summary?: string;
  skills?: string[];
  experience?: string[];
}
