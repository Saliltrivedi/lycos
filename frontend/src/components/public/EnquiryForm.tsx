'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { usePathname } from 'next/navigation';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { BsCheckCircleFill, BsSend } from 'react-icons/bs';
import { Spinner } from 'react-bootstrap';

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{10,15}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Enter a valid email').max(150).optional().or(z.literal('')),
  courseId: z.string().optional(),
  message: z.string().trim().max(2000, 'Message is too long').optional(),
  website: z.string().optional(), // honeypot
});
type FormValues = z.infer<typeof schema>;

export default function EnquiryForm({
  courses,
  defaultCourseId,
  source,
  compact,
  onDone,
  dark,
}: {
  courses: { id: string; title: string }[];
  defaultCourseId?: string;
  source?: string;
  compact?: boolean;
  onDone?: () => void;
  dark?: boolean;
}) {
  const pathname = usePathname();
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { courseId: defaultCourseId ?? '' } });

  const onSubmit = async (values: FormValues) => {
    try {
      const res = await fetch('/api/v1/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, sourcePage: `${pathname}${source ? ` (${source})` : ''}` }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        json?.errors?.forEach((e: { field: string; message: string }) => setError(e.field as keyof FormValues, { message: e.message }));
        throw new Error(json?.message || 'Could not send your enquiry');
      }
      toast.success(json.message || 'Thank you! We will contact you shortly.');
      reset({ courseId: defaultCourseId ?? '' });
      setDone(true);
      onDone?.();
    } catch (e: any) {
      toast.error(e.message || 'Something went wrong. Please try again.');
    }
  };

  if (done) {
    return (
      <div className="text-center py-4" role="status">
        <BsCheckCircleFill size={56} className="text-success mb-3" />
        <h3 className="h4 fw-800">Thank you!</h3>
        <p className={dark ? 'text-white-75' : 'text-muted'}>Your enquiry has been received. Our counsellor will contact you shortly.</p>
        <button type="button" className={`btn ${dark ? 'btn-glass' : 'btn-outline-primary'} btn-sm`} onClick={() => setDone(false)}>
          Send another enquiry
        </button>
      </div>
    );
  }

  const field = (name: keyof FormValues) => ({ id: `enq-${source ?? 'f'}-${name}`, 'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `enq-${source ?? 'f'}-${name}-err` : undefined });
  const err = (name: keyof FormValues) =>
    errors[name] && (
      <div id={`enq-${source ?? 'f'}-${name}-err`} className="invalid-feedback d-block">
        {errors[name]?.message as string}
      </div>
    );

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="row g-3">
      <div className="hp-field" aria-hidden="true">
        <label htmlFor={`hp-${source}`}>Website</label>
        <input id={`hp-${source}`} type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>
      <div className={compact ? 'col-12' : 'col-md-6'}>
        <label className="form-label" htmlFor={field('name').id}>
          Full name <span className="text-danger">*</span>
        </label>
        <input className={`form-control ${errors.name ? 'is-invalid' : ''}`} autoComplete="name" placeholder="Your name" {...field('name')} {...register('name')} />
        {err('name')}
      </div>
      <div className={compact ? 'col-12' : 'col-md-6'}>
        <label className="form-label" htmlFor={field('phone').id}>
          Mobile number <span className="text-danger">*</span>
        </label>
        <input className={`form-control ${errors.phone ? 'is-invalid' : ''}`} type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" {...field('phone')} {...register('phone')} />
        {err('phone')}
      </div>
      <div className={compact ? 'col-12' : 'col-md-6'}>
        <label className="form-label" htmlFor={field('email').id}>
          Email <span className="text-muted fw-normal">(optional)</span>
        </label>
        <input className={`form-control ${errors.email ? 'is-invalid' : ''}`} type="email" autoComplete="email" placeholder="you@example.com" {...field('email')} {...register('email')} />
        {err('email')}
      </div>
      <div className={compact ? 'col-12' : 'col-md-6'}>
        <label className="form-label" htmlFor={field('courseId').id}>
          Course of interest
        </label>
        <select className="form-select" {...field('courseId')} {...register('courseId')}>
          <option value="">Not sure yet / general enquiry</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>
      <div className="col-12">
        <label className="form-label" htmlFor={field('message').id}>
          Message
        </label>
        <textarea className={`form-control ${errors.message ? 'is-invalid' : ''}`} rows={compact ? 3 : 4} placeholder="Tell us about your goals or preferred batch timing" {...field('message')} {...register('message')} />
        {err('message')}
      </div>
      <div className="col-12">
        <button type="submit" className="btn btn-brand btn-lg w-100" disabled={isSubmitting}>
          {isSubmitting ? <Spinner size="sm" aria-label="Sending" /> : <BsSend />} {isSubmitting ? 'Sending…' : 'Send Enquiry'}
        </button>
      </div>
    </form>
  );
}
