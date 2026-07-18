import { createAuthRefreshCoordinator, isRefreshExempt } from './auth-refresh-coordinator';

interface FakeRequest {
  url: string;
  _retriedAfterRefresh?: boolean;
}

function buildCoordinator(overrides?: { refresh?: jest.Mock; retryRequest?: jest.Mock }) {
  const refresh = overrides?.refresh ?? jest.fn().mockResolvedValue(undefined);
  const retryRequest = overrides?.retryRequest ?? jest.fn().mockResolvedValue('retried-response');

  const coordinator = createAuthRefreshCoordinator<FakeRequest, string>({
    refresh,
    retryRequest,
  });

  return { coordinator, refresh, retryRequest };
}

describe('isRefreshExempt', () => {
  it('is true for the auth endpoints that must never trigger a refresh', () => {
    expect(isRefreshExempt('/auth/login')).toBe(true);
    expect(isRefreshExempt('/auth/register')).toBe(true);
    expect(isRefreshExempt('/auth/refresh')).toBe(true);
  });

  it('is false for any other endpoint', () => {
    expect(isRefreshExempt('/users/me')).toBe(false);
    expect(isRefreshExempt('/interviews/123')).toBe(false);
    expect(isRefreshExempt(undefined)).toBe(false);
  });
});

describe('createAuthRefreshCoordinator', () => {
  it('refreshes then retries once and resolves for a lone 401', async () => {
    const { coordinator, refresh, retryRequest } = buildCoordinator();
    const request: FakeRequest = { url: '/interviews/1' };

    const result = await coordinator.handleUnauthorized(request, new Error('401'));

    expect(result).toBe('retried-response');
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(retryRequest).toHaveBeenCalledWith(request);
    expect(request._retriedAfterRefresh).toBe(true);
  });

  it('shares exactly one refresh call across concurrent 401s', async () => {
    let resolveRefresh: () => void = () => {};
    const refresh = jest.fn().mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveRefresh = resolve;
        }),
    );
    const retryRequest = jest.fn().mockResolvedValue('ok');
    const { coordinator } = buildCoordinator({ refresh, retryRequest });

    const requests: FakeRequest[] = [1, 2, 3, 4, 5].map((n) => ({ url: `/thing/${n}` }));
    const pending = requests.map((request) =>
      coordinator.handleUnauthorized(request, new Error('401')),
    );

    // All five calls have synchronously reached (and shared) the in-flight
    // refresh promise before it resolves.
    expect(refresh).toHaveBeenCalledTimes(1);

    resolveRefresh();
    const results = await Promise.all(pending);

    expect(results).toEqual(['ok', 'ok', 'ok', 'ok', 'ok']);
    expect(retryRequest).toHaveBeenCalledTimes(5);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('starts a new refresh for a 401 that arrives after the previous refresh settled', async () => {
    const refresh = jest.fn().mockResolvedValue(undefined);
    const { coordinator } = buildCoordinator({ refresh });

    await coordinator.handleUnauthorized({ url: '/a' }, new Error('401'));
    await coordinator.handleUnauthorized({ url: '/b' }, new Error('401'));

    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('rejects with the original error (not the refresh call error) when refresh fails', async () => {
    const originalError = new Error('original 401');
    const refresh = jest.fn().mockRejectedValue(new Error('refresh failed'));
    const retryRequest = jest.fn();
    const { coordinator } = buildCoordinator({ refresh, retryRequest });

    await expect(
      coordinator.handleUnauthorized({ url: '/interviews/1' }, originalError),
    ).rejects.toBe(originalError);
    expect(retryRequest).not.toHaveBeenCalled();
  });

  it('never attempts a refresh for the auth endpoints themselves', async () => {
    const { coordinator, refresh, retryRequest } = buildCoordinator();
    const originalError = new Error('401');

    for (const url of ['/auth/login', '/auth/register', '/auth/refresh']) {
      await expect(coordinator.handleUnauthorized({ url }, originalError)).rejects.toBe(
        originalError,
      );
    }

    expect(refresh).not.toHaveBeenCalled();
    expect(retryRequest).not.toHaveBeenCalled();
  });

  it('does not loop when a request 401s again after already being retried', async () => {
    const { coordinator, refresh, retryRequest } = buildCoordinator();
    const originalError = new Error('401 again');
    const request: FakeRequest = { url: '/interviews/1', _retriedAfterRefresh: true };

    await expect(coordinator.handleUnauthorized(request, originalError)).rejects.toBe(
      originalError,
    );
    expect(refresh).not.toHaveBeenCalled();
    expect(retryRequest).not.toHaveBeenCalled();
  });
});
