import { Button } from '@/components/ui/Button';

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

/**
 * Shared error boundary UI for any failed query/mutation that needs an
 * inline, perceivable error with a way forward (not just a toast).
 * See docs/COMPONENT_GUIDELINES.md §10.
 */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center gap-3 py-12 text-center"
    >
      <p className="text-sm text-slate-600">{message}</p>
      {onRetry ? (
        <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}
