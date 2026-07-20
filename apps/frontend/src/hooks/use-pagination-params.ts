import { useSearchParams } from 'react-router-dom';
import { PAGINATION } from '@/config/constants';

const PAGE_PARAM = 'page';

export interface UsePaginationParamsResult {
  page: number;
  setPage: (page: number) => void;
}

/**
 * Reads/writes the `page` URL search param. Pagination position lives in the
 * URL, not component state (docs/CODING_STANDARDS.md §4), so a paginated
 * list (e.g. the assessment history screen) survives a refresh on the same
 * page instead of silently resetting to page 1.
 *
 * Generic and feature-agnostic — belongs in `hooks/`, not any one feature,
 * per docs/ARCHITECTURE.md ("Cross-feature generic hooks (debounce,
 * pagination params, ...)").
 */
export function usePaginationParams(): UsePaginationParamsResult {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawPage = Number(searchParams.get(PAGE_PARAM));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : PAGINATION.defaultPage;

  function setPage(nextPage: number): void {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set(PAGE_PARAM, String(nextPage));
      return next;
    });
  }

  return { page, setPage };
}
