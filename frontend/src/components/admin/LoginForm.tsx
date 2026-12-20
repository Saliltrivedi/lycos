'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Spinner } from 'react-bootstrap';
import { BsEye, BsEyeSlash, BsBoxArrowInRight } from 'react-icons/bs';
import { api, ApiError } from '@/lib/admin-api';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().default(false),
});

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { remember: true } });

  const onSubmit = handleSubmit(async (v) => {
    setError('');
    try {
      await api.post('/auth/login', v);
      const next = params.get('next');
      router.replace(next && next.startsWith('/admin') ? next : '/admin');
      router.refresh();
    } catch (e) {
      setError((e as ApiError).message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <h2 className="h3 fw-800 mb-1">Welcome back</h2>
      <p className="text-muted mb-4">Sign in to the admin dashboard.</p>
      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
      <div className="mb-3">
        <label className="form-label" htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="username" className={`form-control form-control-lg ${errors.email ? 'is-invalid' : ''}`} {...register('email')} />
        {errors.email && <div className="invalid-feedback">{errors.email.message}</div>}
      </div>
      <div className="mb-3">
        <div className="d-flex justify-content-between">
          <label className="form-label" htmlFor="password">Password</label>
          <Link href="/admin/forgot-password" className="small fw-semibold">Forgot password?</Link>
        </div>
        <div className="input-group input-group-lg">
          <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" className={`form-control ${errors.password ? 'is-invalid' : ''}`} {...register('password')} />
          <button type="button" className="btn btn-outline-secondary" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <BsEyeSlash /> : <BsEye />}
          </button>
        </div>
        {errors.password && <div className="invalid-feedback d-block">{errors.password.message}</div>}
      </div>
      <div className="form-check mb-4">
        <input id="remember" type="checkbox" className="form-check-input" {...register('remember')} />
        <label htmlFor="remember" className="form-check-label">Keep me signed in for 7 days</label>
      </div>
      <button type="submit" className="btn btn-brand btn-lg w-100" disabled={isSubmitting}>
        {isSubmitting ? <Spinner size="sm" /> : <BsBoxArrowInRight />} Sign in
      </button>
    </form>
  );
}
