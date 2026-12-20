'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Spinner } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { BsArrowLeft, BsEnvelopeCheck } from 'react-icons/bs';
import { api, ApiError } from '@/lib/admin-api';

export const passwordRule = z
  .string()
  .min(8, 'At least 8 characters')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/[0-9]/, 'Add a number')
  .regex(/[^A-Za-z0-9]/, 'Add a special character');

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ email: string }>({ resolver: zodResolver(z.object({ email: z.string().email('Enter a valid email') })) });
  const onSubmit = handleSubmit(async (v) => {
    try {
      await api.post('/auth/forgot-password', v);
      setSent(true);
    } catch (e) {
      toast.error((e as ApiError).message);
    }
  });
  if (sent)
    return (
      <div className="text-center">
        <BsEnvelopeCheck size={48} className="text-primary mb-3" />
        <h2 className="h4 fw-800">Check your inbox</h2>
        <p className="text-muted">If an account exists for that email, we&rsquo;ve sent a reset link. It expires in 1 hour.</p>
        <Link href="/admin/login" className="btn btn-outline-primary"><BsArrowLeft /> Back to sign in</Link>
      </div>
    );
  return (
    <form onSubmit={onSubmit} noValidate>
      <h2 className="h3 fw-800 mb-1">Forgot password</h2>
      <p className="text-muted mb-4">Enter your email and we&rsquo;ll send you a reset link.</p>
      <label className="form-label" htmlFor="email">Email</label>
      <input id="email" type="email" className={`form-control form-control-lg ${errors.email ? 'is-invalid' : ''}`} {...register('email')} />
      {errors.email && <div className="invalid-feedback">{errors.email.message}</div>}
      <button type="submit" className="btn btn-brand btn-lg w-100 mt-4" disabled={isSubmitting}>{isSubmitting && <Spinner size="sm" />} Send reset link</button>
      <div className="text-center mt-3"><Link href="/admin/login" className="small fw-semibold"><BsArrowLeft /> Back to sign in</Link></div>
    </form>
  );
}

const resetSchema = z.object({ password: passwordRule, confirmPassword: z.string() }).refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get('token') ?? '';
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) });
  const onSubmit = handleSubmit(async (v) => {
    try {
      const res = await api.post('/auth/reset-password', { ...v, token });
      toast.success(res.message);
      router.replace('/admin/login');
    } catch (e) {
      toast.error((e as ApiError).message);
    }
  });
  if (!token) return <div className="alert alert-warning">This reset link is incomplete. Request a new one from the <Link href="/admin/forgot-password">forgot password</Link> page.</div>;
  return (
    <form onSubmit={onSubmit} noValidate>
      <h2 className="h3 fw-800 mb-1">Set a new password</h2>
      <p className="text-muted mb-4">Use at least 8 characters with upper and lower case letters, a number and a symbol.</p>
      <div className="mb-3">
        <label className="form-label" htmlFor="password">New password</label>
        <input id="password" type="password" autoComplete="new-password" className={`form-control form-control-lg ${errors.password ? 'is-invalid' : ''}`} {...register('password')} />
        {errors.password && <div className="invalid-feedback">{errors.password.message}</div>}
      </div>
      <div className="mb-3">
        <label className="form-label" htmlFor="confirmPassword">Confirm password</label>
        <input id="confirmPassword" type="password" autoComplete="new-password" className={`form-control form-control-lg ${errors.confirmPassword ? 'is-invalid' : ''}`} {...register('confirmPassword')} />
        {errors.confirmPassword && <div className="invalid-feedback">{errors.confirmPassword.message}</div>}
      </div>
      <button type="submit" className="btn btn-brand btn-lg w-100" disabled={isSubmitting}>{isSubmitting && <Spinner size="sm" />} Update password</button>
    </form>
  );
}
