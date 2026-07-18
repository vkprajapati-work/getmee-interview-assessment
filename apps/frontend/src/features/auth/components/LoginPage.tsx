import { AuthCard } from './AuthCard';
import { LoginForm } from './LoginForm';

export function LoginPage() {
  return (
    <AuthCard title="Log in" subtitle="Practice your next interview.">
      <LoginForm />
    </AuthCard>
  );
}
