import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApiError } from '@/types/api';
import { useCurrentUser } from '../hooks/use-current-user';
import { ProtectedRoute } from './ProtectedRoute';

jest.mock('../hooks/use-current-user', () => ({
  useCurrentUser: jest.fn(),
}));

const mockedUseCurrentUser = useCurrentUser as jest.Mock;

function renderProtected(
  routeElement: ReactElement,
  options: { initialPath?: string; extraRoutes?: ReactElement } = {},
) {
  return render(
    <MemoryRouter initialEntries={[options.initialPath ?? '/protected']}>
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/" element={<div>Home page</div>} />
        <Route element={routeElement}>
          <Route path="/protected" element={<div>Secret content</div>} />
        </Route>
        {options.extraRoutes}
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a perceivable loading state while the session check is in flight', () => {
    mockedUseCurrentUser.mockReturnValue({ isPending: true, isError: false, data: undefined });

    renderProtected(<ProtectedRoute />);

    expect(screen.getByRole('status')).toHaveTextContent('Checking your session…');
  });

  it('redirects to /login when the session check comes back unauthenticated', () => {
    mockedUseCurrentUser.mockReturnValue({
      isPending: false,
      isError: true,
      error: new ApiError(401, { code: 'UNAUTHORIZED', message: 'Not authenticated' }),
      data: undefined,
    });

    renderProtected(<ProtectedRoute />);

    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Secret content')).not.toBeInTheDocument();
  });

  it('renders the protected content once authenticated', () => {
    mockedUseCurrentUser.mockReturnValue({
      isPending: false,
      isError: false,
      data: { id: '1', name: 'Ada', email: 'ada@example.com', role: 'candidate', isActive: true },
    });

    renderProtected(<ProtectedRoute />);

    expect(screen.getByText('Secret content')).toBeInTheDocument();
  });

  it('shows a retryable error state (not a login redirect) for a non-401 failure', async () => {
    const refetch = jest.fn();
    mockedUseCurrentUser.mockReturnValue({
      isPending: false,
      isError: true,
      error: new ApiError(0, { code: 'NETWORK_ERROR', message: 'network down' }),
      data: undefined,
      refetch,
    });
    const user = userEvent.setup();

    renderProtected(<ProtectedRoute />);

    expect(
      screen.getByText("Can't reach the server — check your connection and retry."),
    ).toBeInTheDocument();
    expect(screen.queryByText('Login page')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('redirects home when authenticated but the role is not allowed', () => {
    mockedUseCurrentUser.mockReturnValue({
      isPending: false,
      isError: false,
      data: { id: '1', name: 'Ada', email: 'ada@example.com', role: 'candidate', isActive: true },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/" element={<div>Home page</div>} />
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<div>Admin page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Home page')).toBeInTheDocument();
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument();
  });
});
