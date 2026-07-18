/**
 * Endpoints that must never trigger a transparent refresh attempt:
 * - `/auth/login` and `/auth/register` happen before any session exists.
 * - `/auth/refresh` is the refresh call itself — a 401 here IS the
 *   "refresh failed" case, not something to retry by refreshing again.
 */
const REFRESH_EXEMPT_PATHS = ['/auth/login', '/auth/register', '/auth/refresh'] as const;

export function isRefreshExempt(url: string | undefined): boolean {
  return REFRESH_EXEMPT_PATHS.some((path) => (url ?? '').includes(path));
}

/**
 * Minimal shape the coordinator needs from a failed request so it can
 * recognize a request it already retried once. Kept structural (rather than
 * importing axios types here) so the unit stays trivially testable with a
 * plain fake object.
 */
export interface RefreshableRequest {
  url?: string;
  _retriedAfterRefresh?: boolean;
}

export interface AuthRefreshCoordinatorDeps<TRequest extends RefreshableRequest, TResult> {
  /** Calls `POST /auth/refresh`. Must reject if the refresh token is missing/expired/revoked. */
  refresh: () => Promise<unknown>;
  /** Re-issues `request` (after a successful refresh) and returns its result. */
  retryRequest: (request: TRequest) => Promise<TResult>;
}

export interface AuthRefreshCoordinator<TRequest extends RefreshableRequest, TResult> {
  /**
   * Call from a `401` response handler. Resolves with the retried request's
   * result on a successful refresh; rejects with `originalError` unchanged
   * when the request is exempt, already retried once, or the refresh itself
   * fails.
   */
  handleUnauthorized: (request: TRequest, originalError: unknown) => Promise<TResult>;
}

/**
 * Coordinates transparent access-token refresh on `401`s.
 *
 * Single-flight: concurrent 401s share exactly one in-flight `refresh()`
 * call instead of each triggering its own — the backend's refresh token is
 * single-use/rotating, so N simultaneous refresh calls would make N-1 of
 * them fail spuriously. Every caller awaits the same promise; once it
 * settles (success or failure), the next 401 starts a fresh refresh.
 *
 * Retry-once: a request is retried exactly one time after a successful
 * refresh (marked via `_retriedAfterRefresh`), so a request that 401s again
 * post-retry surfaces that failure instead of looping.
 */
export function createAuthRefreshCoordinator<TRequest extends RefreshableRequest, TResult>({
  refresh,
  retryRequest,
}: AuthRefreshCoordinatorDeps<TRequest, TResult>): AuthRefreshCoordinator<TRequest, TResult> {
  let inFlightRefresh: Promise<unknown> | null = null;

  function refreshOnce(): Promise<unknown> {
    if (!inFlightRefresh) {
      inFlightRefresh = refresh().finally(() => {
        inFlightRefresh = null;
      });
    }
    return inFlightRefresh;
  }

  return {
    async handleUnauthorized(request, originalError) {
      if (request._retriedAfterRefresh || isRefreshExempt(request.url)) {
        throw originalError;
      }

      try {
        await refreshOnce();
      } catch {
        throw originalError;
      }

      request._retriedAfterRefresh = true;
      return retryRequest(request);
    },
  };
}
