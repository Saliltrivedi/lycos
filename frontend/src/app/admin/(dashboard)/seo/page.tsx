'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Nav, Spinner } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { BsCheck2 } from 'react-icons/bs';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import FormField from '@/components/admin/fields/FormField';
import { Skeleton } from '@/components/ui/Skeleton';
import { api, ApiError } from '@/lib/admin-api';
import { zs } from '@/lib/admin-schemas';
import { confirmDiscard, useUnsavedChanges } from '@/hooks/useUnsavedChanges';

type Seo = { pageKey: string; metaTitle: string | null; metaDescription: string | null; keywords: string | null; ogImage: string | null };
const LABELS: Record<string, string> = { global: 'Global defaults', home: 'Home', about: 'About', courses: 'Courses', gallery: 'Gallery', contact: 'Contact', verify: 'Verify certificate', announcements: 'Announcements' };
const schema = z.object({ metaTitle: zs.opt(70), metaDescription: zs.opt(170), keywords: zs.opt(300), ogImage: zs.url() });

function SeoForm({ row, onDirty }: { row: Seo; onDirty: (d: boolean) => void }) {
  const qc = useQueryClient();
  const { register, control, handleSubmit, reset, setValue, setError, watch, formState: { errors, isDirty, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { metaTitle: row.metaTitle ?? '', metaDescription: row.metaDescription ?? '', keywords: row.keywords ?? '', ogImage: row.ogImage ?? '' } as any });
  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);
  const v = watch();
  const submit = handleSubmit(async (data) => {
    try {
      const res = await api.put<Seo>(`/admin/seo/${row.pageKey}`, data);
      toast.success(res.message);
      reset({ metaTitle: res.data.metaTitle ?? '', metaDescription: res.data.metaDescription ?? '', keywords: res.data.keywords ?? '', ogImage: res.data.ogImage ?? '' });
      qc.invalidateQueries({ queryKey: ['/admin/seo'] });
    } catch (e) {
      const err = e as ApiError;
      err.fieldErrors?.forEach((fe) => setError(fe.field as any, { message: fe.message }));
      toast.error(err.message);
    }
  });
  const props = { control, register, errors, setValue, values: v };
  const title = (v.metaTitle as string) || 'Page title';
  const desc = (v.metaDescription as string) || 'Meta description appears here in search results.';
  return (
    <form onSubmit={submit} noValidate>
      <div className="row g-3">
        <FormField {...props} field={{ name: 'metaTitle', label: `Meta title (${(v.metaTitle ?? '').length}/70)`, type: 'text', help: row.pageKey === 'global' ? 'Used when a page has no title of its own.' : 'Shown as the browser tab and search-result title. 50–60 characters is ideal.' }} />
        <FormField {...props} field={{ name: 'metaDescription', label: `Meta description (${(v.metaDescription ?? '').length}/170)`, type: 'textarea', rows: 3, help: '140–160 characters is ideal.' }} />
        <FormField {...props} field={{ name: 'keywords', label: 'Keywords (comma-separated)', type: 'text' }} />
        <FormField {...props} field={{ name: 'ogImage', label: 'Social share image (1200×630)', type: 'image', folder: 'seo' }} />
      </div>
      <div className="mt-4">
        <div className="small fw-bold text-muted mb-2">Search result preview</div>
        <div className="p-3 rounded-3 border bg-body" style={{ maxWidth: 600 }}>
          <div className="small text-success text-truncate">{typeof window !== 'undefined' ? window.location.origin : ''}{row.pageKey === 'home' || row.pageKey === 'global' ? '' : `/${row.pageKey === 'verify' ? 'verify-certificate' : row.pageKey}`}</div>
          <div className="fs-5 text-truncate" style={{ color: '#1a0dab' }}>{title}</div>
          <div className="small text-muted" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{desc}</div>
        </div>
      </div>
      <div className="unsaved-bar">
        {isDirty && <span className="small text-warning me-auto align-self-center">You have unsaved changes</span>}
        <button type="submit" className="btn btn-primary" disabled={isSubmitting || !isDirty}>{isSubmitting ? <Spinner size="sm" /> : <BsCheck2 />} Save</button>
      </div>
    </form>
  );
}

export default function SeoPage() {
  const q = useQuery({ queryKey: ['/admin/seo'], queryFn: () => api.get<Seo[]>('/admin/seo').then((r) => r.data) });
  const [key, setKey] = useState('global');
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);
  const row = q.data?.find((r) => r.pageKey === key);
  return (
    <RequireRole roles={['ADMIN']}>
      <PageHeader title="SEO" subtitle="Titles, descriptions and share images for each public page. Courses and announcements have their own SEO fields." />
      <div className="row g-4">
        <div className="col-lg-3">
          <Nav variant="pills" className="flex-lg-column gap-1 admin-card p-2" activeKey={key} onSelect={(k) => { if (k && k !== key && (!dirty || confirmDiscard())) { setDirty(false); setKey(k); } }}>
            {(q.data ?? []).map((r) => (
              <Nav.Item key={r.pageKey}><Nav.Link eventKey={r.pageKey}>{LABELS[r.pageKey] ?? r.pageKey}</Nav.Link></Nav.Item>
            ))}
          </Nav>
        </div>
        <div className="col-lg-9">
          <div className="admin-card admin-card-body">
            {q.isLoading || !row ? <div className="d-grid gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height={44} />)}</div> : <SeoForm key={row.pageKey} row={row} onDirty={setDirty} />}
          </div>
        </div>
      </div>
    </RequireRole>
  );
}
