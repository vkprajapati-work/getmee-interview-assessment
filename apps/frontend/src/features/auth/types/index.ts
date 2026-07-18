import type { Location } from 'react-router-dom';

export const USER_ROLES = ['candidate', 'interviewer', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

/** `location.state` shape set by `ProtectedRoute` when redirecting to `/login`. */
export interface AuthRedirectState {
  from?: Location;
}
