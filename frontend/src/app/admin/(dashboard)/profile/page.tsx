'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { Spinner } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { BsCheck2, BsShieldLock } from 'react-icons/bs';
import PageHeader from '@/components/admin/PageHeader';
import FormField from '@/components/admin/fields/FormField';
import { ROLE_LABEL, useAuth } from '@/components/admin/AuthContext';
import { passwordRule } from '@/components/admin/PasswordForms';
import { api, ApiError } from '@/lib/admin-api';
import { formatDateTime } from '@/lib/utils';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Enter a valid email'),
  avatar: z.preprocess((v) => (v === '' ? null : v), z.string().nullable()),
});
const pwSchema = z
  .object({ currentPassword: z.string().min(1, 'Current password is required'), newPassword: passwordRule, confirmPassword: z.string() })
  .refine((d) => d.newPassword === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })
  .refine((d) => d.newPassword !== d.currentPassword, { path: ['newPassword'], message: 'New password must be different' });

function useServerErrors(setError: (f: any, e: { message: string }) => void) {
  return (e: unknown) => {
    const err = e as ApiError;
    err.fieldErrors?.forEach((fe) => setError(fe.field, { message: fe.message }));
    toast.error(err.message);
  };
}

export default function ProfilePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const pf = useForm({ resolver: zodResolver(profileSchema), defaultValues: { name: user.name, email: user.email, avatar: user.avatar ?? '' } as any });
  const pw = useForm({ resolver: zodResolver(pwSchema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });
  useUnsavedChanges(pf.formState.isDirty);
  const pfErr = useServerErrors(pf.setError);
  const pwErr = useServerErrors(pw.setError);

  const saveProfile = pf.handleSubmit(async (v) => {
    try {
      const res = await api.put<any>('/auth/profile', v);
      toast.success(res.message);
      qc.setQueryData(['me'], res.data);
      pf.reset({ name: res.data.name, email: res.data.email, avatar: res.data.avatar ?? '' });
    } catch (e) {
      pfErr(e);
    }
  });
  const savePassword = pw.handleSubmit(async (v) => {
    try {
      const res = await api.put('/auth/change-password', v);
      toast.success(res.message);
      pw.reset();
    } catch (e) {
      pwErr(e);
    }
  });

  const pv = pf.watch();
  const wv = pw.watch();
  return (
    <>
      <PageHeader title="My profile" subtitle={`${ROLE_LABEL[user.role]} · Last login ${user.lastLoginAt ? formatDateTime(user.lastLoginAt) : '—'}`} />
      <div className="row g-4">
        <div className="col-lg-7">
          <form className="admin-card admin-card-body" onSubmit={saveProfile} noValidate>
            <h2 className="h6 fw-800 mb-3">Profile details</h2>
            <div className="row g-3">
              <FormField field={{ name: 'avatar', label: 'Photo', type: 'image', col: 4, folder: 'avatars', square: true }} control={pf.control} register={pf.register} errors={pf.formState.errors} setValue={pf.setValue} values={pv} />
              <div className="col-md-8 d-grid gap-3 align-content-start">
                <FormField field={{ name: 'name', label: 'Full name', type: 'text', required: true }} control={pf.control} register={pf.register} errors={pf.formState.errors} setValue={pf.setValue} values={pv} />
                <FormField field={{ name: 'email', label: 'Email (used to sign in)', type: 'email', required: true }} control={pf.control} register={pf.register} errors={pf.formState.errors} setValue={pf.setValue} values={pv} />
              </div>
            </div>
            <div className="text-end mt-3">
              <button type="submit" className="btn btn-primary" disabled={pf.formState.isSubmitting || !pf.formState.isDirty}>{pf.formState.isSubmitting ? <Spinner size="sm" /> : <BsCheck2 />} Save profile</button>
            </div>
          </form>
        </div>
        <div className="col-lg-5">
          <form className="admin-card admin-card-body" onSubmit={savePassword} noValidate>
            <h2 className="h6 fw-800 mb-1"><BsShieldLock /> Change password</h2>
            <p className="small text-muted">At least 8 characters with upper- and lower-case letters, a number and a symbol. Other devices will be signed out.</p>
            <div className="row g-3">
              <FormField field={{ name: 'currentPassword', label: 'Current password', type: 'password' }} control={pw.control} register={pw.register} errors={pw.formState.errors} setValue={pw.setValue} values={wv} />
              <FormField field={{ name: 'newPassword', label: 'New password', type: 'password' }} control={pw.control} register={pw.register} errors={pw.formState.errors} setValue={pw.setValue} values={wv} />
              <FormField field={{ name: 'confirmPassword', label: 'Confirm new password', type: 'password' }} control={pw.control} register={pw.register} errors={pw.formState.errors} setValue={pw.setValue} values={wv} />
            </div>
            <div className="text-end mt-3">
              <button type="submit" className="btn btn-primary" disabled={pw.formState.isSubmitting}>{pw.formState.isSubmitting && <Spinner size="sm" />} Update password</button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
