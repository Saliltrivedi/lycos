import { Suspense } from 'react';
import AuthLayout from '@/components/admin/AuthLayout';
import { ResetPasswordForm } from '@/components/admin/PasswordForms';

export const metadata = { title: 'Reset password' };

export default function ResetPage() {
  return (
    <AuthLayout>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}
