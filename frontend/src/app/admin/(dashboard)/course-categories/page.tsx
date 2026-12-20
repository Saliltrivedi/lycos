'use client';

import { z } from 'zod';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import RequireRole from '@/components/admin/RequireRole';
import { DynamicIcon } from '@/lib/icons';
import { zs } from '@/lib/admin-schemas';

type C = { id: string; name: string; slug: string; icon: string | null; isActive: boolean; _count?: { courses: number } };

const cfg: ResourceConfig<C> = {
  endpoint: '/admin/course-categories',
  title: 'Course Categories',
  singular: 'Category',
  subtitle: 'Used for the filter pills on the courses page.',
  reorderable: true,
  statusField: 'isActive',
  writeRoles: ['ADMIN', 'EDITOR'],
  deleteRoles: ['ADMIN'],
  columns: [
    { key: 'icon', label: 'Icon', render: (r) => <span className="text-primary"><DynamicIcon name={r.icon} size={20} /></span> },
    { key: 'name', label: 'Name', sortable: true, render: (r) => <><div className="fw-semibold">{r.name}</div><div className="small text-muted">/{r.slug}</div></> },
    { key: 'courses', label: 'Courses', render: (r) => r._count?.courses ?? 0 },
  ],
  schema: z.object({ name: zs.req('Name', 100), slug: z.string().trim().max(120).optional(), icon: zs.opt(60), image: zs.url(), description: zs.opt(500), isActive: zs.bool(), sortOrder: zs.int() }),
  defaults: { name: '', slug: '', icon: 'BsJournalCode', image: null, description: '', isActive: true, sortOrder: 0 },
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true, col: 6 },
    { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'name', col: 6 },
    { name: 'description', label: 'Description', type: 'textarea', rows: 2 },
    { name: 'icon', label: 'Icon', type: 'icon' },
    { name: 'image', label: 'Image (optional)', type: 'image', col: 6, folder: 'categories' },
    { name: 'sortOrder', label: 'Display order', type: 'number', col: 3 },
    { name: 'isActive', label: 'Active', type: 'switch', col: 3 },
  ],
};

export default function Page() {
  return <RequireRole roles={['ADMIN', 'EDITOR']}><ResourceManager cfg={cfg} /></RequireRole>;
}
