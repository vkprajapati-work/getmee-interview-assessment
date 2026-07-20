import { useEffect, useMemo, useRef } from 'react';

export interface DebouncedCallback<Args extends unknown[]> {
  (...args: Args): void;
  /** Cancels a pending invocation without running it. */
  cancel: () => void;
}

/**
 * Returns a debounced version of `callback` that waits `delayMs` after the
 * last call before actually invoking it. The returned function is stable
 * across renders (callers don't need to memoize `callback`) and exposes
 * `.cancel()` so a caller can abort a pending call right before it would
 * otherwise fire — used by the interview practice session to flush/cancel a
 * pending autosave the moment the candidate navigates away from a question
 * (see features/interview/hooks/use-answer-autosave.ts).
 *
 * Generic, feature-agnostic, and holds no React-tree state beyond its own
 * timer — this is exactly what docs/ARCHITECTURE.md's `hooks/` folder is
 * for ("Cross-feature generic hooks (debounce, pagination params, ...)").
 */
export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delayMs: number,
): DebouncedCallback<Args> {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useMemo(() => {
    const debounced = (...args: Args): void => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        timeoutRef.current = null;
        callbackRef.current(...args);
      }, delayMs);
    };
    debounced.cancel = (): void => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
    return debounced;
  }, [delayMs]);
}
