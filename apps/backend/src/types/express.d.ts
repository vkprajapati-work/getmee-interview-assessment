import type { AuthenticatedUser } from '../modules/users/users.types.js';

declare global {
  namespace Express {
    interface Request {
      id: string;
      user?: AuthenticatedUser;
    }
  }
}

export {};
