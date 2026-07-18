import { Outlet } from 'react-router-dom';

/**
 * Chrome-free shell for /login and /register: no app header, no health/auth
 * status — just a centered container on a neutral page background so the
 * auth card (see features/auth/components/AuthCard) is the only thing on
 * screen. Kept in app/layout alongside RootLayout since both are top-level
 * router shells, not feature-owned pieces.
 */
export function AuthLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 sm:p-6">
      <Outlet />
    </div>
  );
}
