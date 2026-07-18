import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useCurrentUser } from '../hooks/use-current-user';
import { useLogout } from '../hooks/use-logout';

/** Header widget: login/register links when signed out, name + logout when signed in. */
export function AuthStatus() {
  const { data: user, isPending } = useCurrentUser();
  const logout = useLogout();

  if (isPending) {
    return (
      <span role="status" aria-live="polite" className="text-sm text-slate-400">
        <span className="sr-only">Checking session…</span>
      </span>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <Link to="/login" className="font-medium text-primary-600 hover:underline">
          Log in
        </Link>
        <Link to="/register" className="font-medium text-primary-600 hover:underline">
          Register
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm text-slate-600">
      <span>
        {user.name} <span className="text-slate-400">({user.role})</span>
      </span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        isLoading={logout.isPending}
        onClick={() => logout.mutate()}
      >
        Log out
      </Button>
    </div>
  );
}
