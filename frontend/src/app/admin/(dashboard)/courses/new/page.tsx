'use client';

import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import CourseForm, { COURSE_DEFAULTS } from '@/components/admin/CourseForm';

export default function NewCoursePage() {
  return (
    <RequireRole roles={['ADMIN', 'EDITOR']}>
      <PageHeader title="New course" subtitle="Save as Draft while you work; set status to Published to show it on the website." />
      <CourseForm initial={COURSE_DEFAULTS} />
    </RequireRole>
  );
}
