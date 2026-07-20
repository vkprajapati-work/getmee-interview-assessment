import { cn } from '@/lib/utils';
import type { AutosaveStatus } from '../hooks/use-answer-autosave';

interface AutosaveIndicatorProps {
  status: AutosaveStatus;
}

const STATUS_TEXT: Record<AutosaveStatus, string | null> = {
  idle: null,
  saving: 'Saving…',
  saved: 'Saved',
  // The mutation itself already retried once automatically (see
  // useSaveAnswer); any further edit, or navigating prev/next/complete,
  // triggers another save attempt with the latest text, so an answer is
  // never silently dropped even if this particular attempt failed.
  error: 'Save failed — retrying…',
};

/** Reflects the current question's autosave mutation state (docs/COMPONENT_GUIDELINES.md §14). */
export function AutosaveIndicator({ status }: AutosaveIndicatorProps): JSX.Element | null {
  const text = STATUS_TEXT[status];
  if (!text) {
    return null;
  }
  return (
    <p
      role="status"
      aria-live="polite"
      className={cn('text-xs', status === 'error' ? 'text-red-600' : 'text-slate-400')}
    >
      {text}
    </p>
  );
}
