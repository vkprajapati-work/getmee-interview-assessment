import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApiError } from '@/types/api';
import { authApi } from '../api/auth-api';
import { RegisterForm } from './RegisterForm';

jest.mock('../api/auth-api', () => ({
  authApi: { register: jest.fn() },
}));

function renderRegisterForm(): void {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const withProviders = (children: ReactNode) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  render(
    withProviders(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterForm />} />
          <Route path="/" element={<div>Home page</div>} />
        </Routes>
      </MemoryRouter>,
    ),
  );
}

describe('RegisterForm', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('rejects a password shorter than 8 characters', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('registers and navigates to the authenticated home page on success', async () => {
    (authApi.register as jest.Mock).mockResolvedValue({
      id: '1',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'candidate',
      isActive: true,
      createdAt: new Date().toISOString(),
    });
    const user = userEvent.setup();
    renderRegisterForm();

    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-long-enough-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() =>
      expect(authApi.register).toHaveBeenCalledWith(
        { name: 'Ada Lovelace', email: 'ada@example.com', password: 'a-long-enough-password' },
        expect.anything(),
      ),
    );
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('renders a root-level error when the email is already registered', async () => {
    (authApi.register as jest.Mock).mockRejectedValue(
      new ApiError(409, { code: 'CONFLICT', message: 'Email already registered' }),
    );
    const user = userEvent.setup();
    renderRegisterForm();

    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-long-enough-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Email already registered'),
    );
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });
});
