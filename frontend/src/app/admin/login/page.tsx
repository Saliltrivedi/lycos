import { Suspense } from 'react';
import AuthLayout from '@/components/admin/AuthLayout';
import LoginForm from '@/components/admin/LoginForm';

export const metadata = { title: 'Admin sign in' };

export default function LoginPage() {
  return (
    <AuthLayout>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
