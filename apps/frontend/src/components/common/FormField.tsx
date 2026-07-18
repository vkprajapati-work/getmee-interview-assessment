import { cloneElement, useId, type ReactElement } from 'react';
import { cn } from '@/lib/utils';

interface FormFieldProps {
  label: string;
  error?: string;
  className?: string;
  children: ReactElement;
}

/**
 * Wires a label + a single form control + an aria-describedby error message
 * together. The child element receives `id`, `aria-invalid`, and
 * `aria-describedby` automatically so the caller never has to keep three ids
 * in sync by hand.
 */
export function FormField({ label, error, className, children }: FormFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  const field = cloneElement(children, {
    id,
    'aria-invalid': Boolean(error) || undefined,
    'aria-describedby': error ? errorId : undefined,
  });

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-xs font-medium text-slate-500">
        {label}
      </label>
      {field}
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
