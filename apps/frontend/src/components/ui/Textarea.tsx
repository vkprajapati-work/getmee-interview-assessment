import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

/** Generic multiline text primitive, styled to match `Input` exactly. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-xl border border-transparent bg-slate-100 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors',
        'focus-visible:border-transparent focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        'aria-[invalid=true]:border-red-400 aria-[invalid=true]:bg-red-50 aria-[invalid=true]:focus-visible:ring-red-500',
        className,
      )}
      {...props}
    />
  );
});
