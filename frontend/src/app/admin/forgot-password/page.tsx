import AuthLayout from '@/components/admin/AuthLayout';
import { ForgotPasswordForm } from '@/components/admin/PasswordForms';

export const metadata = { title: 'Forgot password' };

export default function ForgotPage() {
  return (
    <AuthLayout>
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
