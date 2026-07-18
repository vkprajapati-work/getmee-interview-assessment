import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApiError } from '@/types/api';
import { authApi } from '../api/auth-api';
import { LoginForm } from './LoginForm';

jest.mock('../api/auth-api', () => ({
  authApi: { login: jest.fn() },
}));

function renderLoginForm(): void {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const withProviders = (children: ReactNode) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  render(
    withProviders(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginForm />} />
          <Route path="/" element={<div>Home page</div>} />
        </Routes>
      </MemoryRouter>,
    ),
  );
}

describe('LoginForm', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows inline validation errors instead of submitting when the form is empty', async () => {
    const user = userEvent.setup();
    renderLoginForm();

    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('logs in and navigates away on valid credentials', async () => {
    (authApi.login as jest.Mock).mockResolvedValue({
      id: '1',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'candidate',
      isActive: true,
      createdAt: new Date().toISOString(),
    });
    const user = userEvent.setup();
    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'correct-horse-battery-staple');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() =>
      expect(authApi.login).toHaveBeenCalledWith(
        { email: 'ada@example.com', password: 'correct-horse-battery-staple' },
        expect.anything(),
      ),
    );
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('renders a root-level error and stays on the page when the API rejects the credentials', async () => {
    (authApi.login as jest.Mock).mockRejectedValue(
      new ApiError(401, { code: 'UNAUTHORIZED', message: 'Invalid email or password' }),
    );
    const user = userEvent.setup();
    renderLoginForm();

    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password'),
    );
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });
});
