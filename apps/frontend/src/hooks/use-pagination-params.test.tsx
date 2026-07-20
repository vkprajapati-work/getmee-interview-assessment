import { renderHook, act } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { usePaginationParams } from './use-pagination-params';

function wrapper(initialEntries: string[]) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>;
  };
}

describe('usePaginationParams', () => {
  it('defaults to page 1 when no `page` param is present', () => {
    const { result } = renderHook(() => usePaginationParams(), {
      wrapper: wrapper(['/history']),
    });

    expect(result.current.page).toBe(1);
  });

  it('reads an existing `page` param from the URL', () => {
    const { result } = renderHook(() => usePaginationParams(), {
      wrapper: wrapper(['/history?page=3']),
    });

    expect(result.current.page).toBe(3);
  });

  it('falls back to page 1 for an invalid `page` param', () => {
    const { result } = renderHook(() => usePaginationParams(), {
      wrapper: wrapper(['/history?page=not-a-number']),
    });

    expect(result.current.page).toBe(1);
  });

  it('setPage updates the page reflected by the hook', () => {
    const { result } = renderHook(() => usePaginationParams(), {
      wrapper: wrapper(['/history']),
    });

    act(() => {
      result.current.setPage(2);
    });

    expect(result.current.page).toBe(2);
  });
});
