import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

/** Generic select primitive, styled to match `Input`/`Textarea` exactly. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      className={cn(
        'w-full rounded-xl border border-transparent bg-slate-100 px-4 py-2.5 text-sm text-slate-900 transition-colors',
        'focus-visible:border-transparent focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        'aria-[invalid=true]:border-red-400 aria-[invalid=true]:bg-red-50 aria-[invalid=true]:focus-visible:ring-red-500',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});
