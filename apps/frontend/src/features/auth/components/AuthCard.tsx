import type { ReactNode } from 'react';
import { AuthIllustrationPanel } from './AuthIllustrationPanel';

interface AuthCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/**
 * Shared split-card shell for /login and /register: a rounded, shadowed
 * card containing a left form panel (white) and a right decorative panel
 * (AuthIllustrationPanel). On mobile the illustration compresses to a thin
 * strip below the form instead of a side column. Lives in features/auth
 * (not components/common) since only this feature's two pages use it —
 * see docs/COMPONENT_GUIDELINES.md §2.
 */
export function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <div className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl shadow-primary-950/10">
      <div className="flex flex-col md:flex-row">
        <div className="flex w-full flex-col gap-6 px-6 py-10 sm:px-10 md:w-[58%] md:px-12 md:py-14">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h1>
            {subtitle ? <p className="mt-2 text-sm text-slate-500">{subtitle}</p> : null}
          </div>
          {children}
        </div>
        <AuthIllustrationPanel className="h-24 w-full sm:h-32 md:h-auto md:w-[42%]" />
      </div>
    </div>
  );
}
