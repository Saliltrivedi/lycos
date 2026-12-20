'use client';

import { z } from 'zod';
import { BsStarFill } from 'react-icons/bs';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import RequireRole from '@/components/admin/RequireRole';
import { Thumb } from '@/components/admin/Badges';
import { zs } from '@/lib/admin-schemas';

type T = { id: string; studentName: string; photo: string | null; rating: number; review: string; course: { title: string } | null; courseName: string | null; isActive: boolean };

const cfg: ResourceConfig<T> = {
  endpoint: '/admin/testimonials',
  title: 'Testimonials',
  singular: 'Testimonial',
  subtitle: 'Student reviews in the home page slider.',
  reorderable: true,
  statusField: 'isActive',
  writeRoles: ['ADMIN', 'EDITOR'],
  deleteRoles: ['ADMIN', 'EDITOR'],
  reorderLabel: (r) => <span className="fw-semibold">{r.studentName}</span>,
  columns: [
    { key: 'photo', label: 'Photo', render: (r) => <Thumb src={r.photo} round /> },
    { key: 'studentName', label: 'Student', sortable: true, render: (r) => <><div className="fw-semibold">{r.studentName}</div><div className="small text-muted">{r.course?.title ?? r.courseName}</div></> },
    { key: 'rating', label: 'Rating', render: (r) => <span className="text-warning d-inline-flex align-items-center gap-1"><BsStarFill /> {r.rating}</span> },
    { key: 'review', label: 'Review', render: (r) => <span className="small text-muted d-inline-block text-truncate" style={{ maxWidth: 360 }}>{r.review}</span> },
  ],
  schema: z.object({
    studentName: zs.req('Student name', 100),
    photo: zs.url(),
    courseId: zs.uuidOrEmpty(),
    courseName: zs.opt(150),
    rating: z.number().int().min(1, 'Choose a rating').max(5),
    review: zs.req('Review', 1500),
    isActive: zs.bool(),
    sortOrder: zs.int(),
  }),
  defaults: { studentName: '', photo: null, courseId: '', courseName: '', rating: 5, review: '', isActive: true, sortOrder: 0 },
  toForm: (r: any) => ({ ...r, courseId: r.courseId ?? '' }),
  fields: [
    { name: 'photo', label: 'Photo', type: 'image', col: 4, square: true, folder: 'testimonials' },
    { name: 'studentName', label: 'Student name', type: 'text', required: true, col: 8 },
    { name: 'courseId', label: 'Course', type: 'select', col: 6, emptyOption: '— Select a course —', optionsFrom: ['/admin/courses', 'title'] },
    { name: 'courseName', label: 'Or course name (free text)', type: 'text', col: 6 },
    { name: 'rating', label: 'Rating', type: 'rating', col: 6 },
    { name: 'sortOrder', label: 'Display order', type: 'number', col: 3 },
    { name: 'isActive', label: 'Show on website', type: 'switch', col: 3 },
    { name: 'review', label: 'Review', type: 'textarea', required: true, rows: 4 },
  ],
};

export default function Page() {
  return <RequireRole roles={['ADMIN', 'EDITOR']}><ResourceManager cfg={cfg} /></RequireRole>;
}
