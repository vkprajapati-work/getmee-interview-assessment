import { ErrorState } from '@/components/common/ErrorState';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { GENERIC_ERROR_MESSAGE, PAGINATION } from '@/config/constants';
import { usePaginationParams } from '@/hooks/use-pagination-params';
import { ApiError } from '@/types/api';
import { useAssessmentHistory } from '../hooks/use-assessment-history';
import { AssessmentHistoryItem } from './AssessmentHistoryItem';

/**
 * Paginated history of past assessments (FR-9). Page position lives in the
 * URL via usePaginationParams (docs/CODING_STANDARDS.md §4), and the query
 * uses `keepPreviousData` so paging doesn't flash a loading state for rows
 * already on screen (docs/CODING_STANDARDS.md §10).
 */
export function AssessmentHistoryPage(): JSX.Element {
  const { page, setPage } = usePaginationParams();
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useAssessmentHistory(
    page,
    PAGINATION.defaultLimit,
  );

  if (isPending) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-1 items-center justify-center gap-2 py-16 text-sm text-slate-500"
      >
        <Spinner className="h-4 w-4" />
        Loading your assessments…
      </div>
    );
  }

  if (isError) {
    return <ErrorState message={resolveErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Past assessments</h1>
        <p className="mt-1 text-sm text-slate-500">Review your completed interview results.</p>
      </div>

      {data.items.length === 0 ? (
        <p role="status" className="py-12 text-center text-sm text-slate-500">
          No completed interviews yet.
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {data.items.map((assessment) => (
              <li key={assessment.id}>
                <AssessmentHistoryItem assessment={assessment} />
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPage(page - 1)}
              disabled={page <= 1}
            >
              Previous
            </Button>
            <span className="text-sm text-slate-500">
              Page {data.meta.page} of {Math.max(data.meta.totalPages, 1)}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPage(page + 1)}
              disabled={isPlaceholderData || page >= data.meta.totalPages}
            >
              Next
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.status === 0
      ? "Can't reach the server — check your connection and retry."
      : error.message;
  }
  return GENERIC_ERROR_MESSAGE;
}
