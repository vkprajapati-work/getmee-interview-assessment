import { AuthCard } from './AuthCard';
import { RegisterForm } from './RegisterForm';

export function RegisterPage() {
  return (
    <AuthCard
      title="Create your account"
      subtitle="Free for candidates — pick a role and start practising."
    >
      <RegisterForm />
    </AuthCard>
  );
}
