'use client';

import { z } from 'zod';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import RequireRole from '@/components/admin/RequireRole';
import { DynamicIcon } from '@/lib/icons';
import { zs } from '@/lib/admin-schemas';

type Item = { id: string; icon: string; title: string; description: string; isActive: boolean };

const cfg: ResourceConfig<Item> = {
  endpoint: '/admin/why-choose-us',
  title: 'Why Choose Us',
  singular: 'Item',
  subtitle: 'Feature cards shown in the “Why Choose Us” section of the home page.',
  reorderable: true,
  statusField: 'isActive',
  writeRoles: ['ADMIN'],
  deleteRoles: ['ADMIN'],
  columns: [
    { key: 'icon', label: 'Icon', render: (r) => <span className="text-primary"><DynamicIcon name={r.icon} size={22} /></span> },
    { key: 'title', label: 'Title', sortable: true, render: (r) => <span className="fw-semibold">{r.title}</span> },
    { key: 'description', label: 'Description', render: (r) => <span className="small text-muted">{r.description}</span> },
  ],
  schema: z.object({ icon: zs.req('Icon', 60), title: zs.req('Title', 100), description: zs.req('Description', 500), isActive: zs.bool(), sortOrder: zs.int() }),
  defaults: { icon: 'BsStars', title: '', description: '', isActive: true, sortOrder: 0 },
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'description', label: 'Description', type: 'textarea', required: true },
    { name: 'icon', label: 'Icon', type: 'icon', required: true },
    { name: 'sortOrder', label: 'Display order', type: 'number', col: 6 },
    { name: 'isActive', label: 'Show on website', type: 'switch', col: 6 },
  ],
};

export default function Page() {
  return <RequireRole roles={['ADMIN']}><ResourceManager cfg={cfg} /></RequireRole>;
}
