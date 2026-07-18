import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useCurrentUser } from '../hooks/use-current-user';
import { useLogout } from '../hooks/use-logout';
import { AuthStatus } from './AuthStatus';

jest.mock('../hooks/use-current-user', () => ({
  useCurrentUser: jest.fn(),
}));
jest.mock('../hooks/use-logout', () => ({
  useLogout: jest.fn(),
}));

const mockedUseCurrentUser = useCurrentUser as jest.Mock;
const mockedUseLogout = useLogout as jest.Mock;

function renderAuthStatus(): void {
  render(
    <MemoryRouter>
      <AuthStatus />
    </MemoryRouter>,
  );
}

describe('AuthStatus', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows sign-in options when signed out', () => {
    mockedUseCurrentUser.mockReturnValue({ isPending: false, data: null });
    mockedUseLogout.mockReturnValue({ isPending: false, mutate: jest.fn() });

    renderAuthStatus();

    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Register' })).toBeInTheDocument();
  });

  it('shows the user name, role, and a working logout button when signed in', async () => {
    const mutate = jest.fn();
    mockedUseCurrentUser.mockReturnValue({
      isPending: false,
      data: {
        id: '1',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        role: 'admin',
        isActive: true,
      },
    });
    mockedUseLogout.mockReturnValue({ isPending: false, mutate });
    const user = userEvent.setup();

    renderAuthStatus();

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('(admin)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(mutate).toHaveBeenCalledTimes(1);
  });
});
