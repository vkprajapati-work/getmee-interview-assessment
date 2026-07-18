import { Outlet } from 'react-router-dom';
import { AuthStatus } from '@/features/auth';
import { HealthStatusBadge } from '@/features/health';

export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-4">
          <span className="text-lg font-semibold text-slate-900">GetMee Interview Practice</span>
          <div className="flex items-center gap-4">
            <HealthStatusBadge />
            <AuthStatus />
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}
