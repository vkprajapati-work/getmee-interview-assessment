import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { healthApi } from '../api/health-api';
import { HealthStatusBadge } from './HealthStatusBadge';

jest.mock('../api/health-api', () => ({
  healthApi: { get: jest.fn() },
}));

function renderWithQueryClient(children: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
}

describe('HealthStatusBadge', () => {
  it('shows a success badge with uptime when the API reports ok and the DB is connected', async () => {
    (healthApi.get as jest.Mock).mockResolvedValue({
      status: 'ok',
      uptimeSeconds: 125,
      timestamp: new Date().toISOString(),
      mongoConnected: true,
    });

    renderWithQueryClient(<HealthStatusBadge />);

    // role="status" exists in every state (loading included), so wait for the
    // resolved text rather than just the role — a bare findByRole would match
    // the "Checking API…" element on the very first render.
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('API ok · uptime 2m'));
  });

  it('shows a warning badge when the API is ok but the database is disconnected', async () => {
    (healthApi.get as jest.Mock).mockResolvedValue({
      status: 'ok',
      uptimeSeconds: 10,
      timestamp: new Date().toISOString(),
      mongoConnected: false,
    });

    renderWithQueryClient(<HealthStatusBadge />);

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('API ok · DB disconnected'),
    );
  });

  it('shows an unreachable badge when the health request fails', async () => {
    (healthApi.get as jest.Mock).mockRejectedValue(new Error('network error'));

    renderWithQueryClient(<HealthStatusBadge />);

    // The hook retries once on failure (retry: 1), which takes it past the
    // default waitFor timeout — allow enough time for that retry to settle.
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('API unreachable'), {
      timeout: 3000,
    });
  });
});
