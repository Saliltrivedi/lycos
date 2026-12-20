'use client';

import { useQuery } from '@tanstack/react-query';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import CourseForm, { courseToForm } from '@/components/admin/CourseForm';
import { api } from '@/lib/admin-api';
import { Skeleton } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

export default function EditCoursePage({ params }: { params: { id: string } }) {
  const q = useQuery({ queryKey: ['/admin/courses', params.id], queryFn: () => api.get<any>(`/admin/courses/${params.id}`).then((r) => r.data) });
  return (
    <RequireRole roles={['ADMIN', 'EDITOR']}>
      <PageHeader title={q.data?.title ?? 'Edit course'} crumbs={[{ label: 'Dashboard', href: '/admin' }, { label: 'Courses', href: '/admin/courses' }, { label: 'Edit' }]} />
      {q.isLoading ? (
        <div className="admin-card admin-card-body d-grid gap-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} height={44} />)}</div>
      ) : q.isError ? (
        <div className="admin-card"><EmptyState title="Course not found" message={(q.error as Error).message} /></div>
      ) : (
        <CourseForm key={q.data.updatedAt} initial={courseToForm(q.data)} id={params.id} slug={q.data.slug} />
      )}
    </RequireRole>
  );
}
