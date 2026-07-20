export const USER_ROLES = ['candidate', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
}

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  email: string;
}
