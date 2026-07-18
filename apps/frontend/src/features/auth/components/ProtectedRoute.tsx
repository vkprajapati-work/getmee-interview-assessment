import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ErrorState } from '@/components/common/ErrorState';
import { ApiError } from '@/types/api';
import { useCurrentUser } from '../hooks/use-current-user';
import type { UserRole } from '../types';

interface ProtectedRouteProps {
  /** Restrict this route (and its children) to specific roles. Omit to allow any authenticated user. */
  allowedRoles?: UserRole[];
}

/**
 * Route guard for any authenticated area of the app. Generic and reusable —
 * every future resume/interview/assessment route mounts under one of these.
 *
 * - While the session check is in flight: a perceivable loading state.
 * - Unauthenticated (401): redirect to /login, remembering where to return.
 * - A real failure (network/server error, not 401): an ErrorState with retry
 *   — an unreachable API is not the same thing as "logged out".
 * - Authenticated but role not permitted: redirect home.
 */
export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const location = useLocation();
  const { data: user, isPending, isError, error, refetch } = useCurrentUser();

  if (isPending) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-1 items-center justify-center py-16 text-sm text-slate-500"
      >
        Checking your session…
      </div>
    );
  }

  if (isError) {
    if (error instanceof ApiError && error.status === 401) {
      return <Navigate to="/login" replace state={{ from: location }} />;
    }
    return (
      <ErrorState
        message="Can't reach the server — check your connection and retry."
        onRetry={() => void refetch()}
      />
    );
  }

  if (!user) {
    // Resolved but unauthenticated — either a genuine 401 handled above never
    // fired (shouldn't happen) or a client-side logout cleared the cache.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
