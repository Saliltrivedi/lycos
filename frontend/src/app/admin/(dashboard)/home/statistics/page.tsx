'use client';

import { z } from 'zod';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import RequireRole from '@/components/admin/RequireRole';
import { DynamicIcon } from '@/lib/icons';
import { zs } from '@/lib/admin-schemas';

type Stat = { id: string; label: string; value: number; suffix: string | null; icon: string | null; isActive: boolean };

const cfg: ResourceConfig<Stat> = {
  endpoint: '/admin/statistics',
  title: 'Statistics',
  singular: 'Statistic',
  subtitle: 'Animated counters on the home and about pages.',
  reorderable: true,
  statusField: 'isActive',
  writeRoles: ['ADMIN'],
  deleteRoles: ['ADMIN'],
  reorderLabel: (r) => <span className="fw-semibold">{r.value.toLocaleString('en-IN')}{r.suffix} {r.label}</span>,
  columns: [
    { key: 'icon', label: 'Icon', render: (r) => <span className="text-primary"><DynamicIcon name={r.icon} size={22} /></span> },
    { key: 'label', label: 'Label', render: (r) => <span className="fw-semibold">{r.label}</span> },
    { key: 'value', label: 'Value', render: (r) => <span className="fw-bold">{r.value.toLocaleString('en-IN')}{r.suffix}</span> },
  ],
  schema: z.object({ label: zs.req('Label', 80), value: zs.int(), suffix: zs.opt(10), icon: zs.opt(60), isActive: zs.bool(), sortOrder: zs.int() }),
  defaults: { label: '', value: 0, suffix: '+', icon: 'BsPeople', isActive: true, sortOrder: 0 },
  fields: [
    { name: 'label', label: 'Label', type: 'text', required: true, col: 6, placeholder: 'Students Trained' },
    { name: 'value', label: 'Value', type: 'number', required: true, col: 3 },
    { name: 'suffix', label: 'Suffix', type: 'text', col: 3, placeholder: '+ or %' },
    { name: 'icon', label: 'Icon', type: 'icon' },
    { name: 'sortOrder', label: 'Display order', type: 'number', col: 6 },
    { name: 'isActive', label: 'Show on website', type: 'switch', col: 6 },
  ],
};

export default function Page() {
  return <RequireRole roles={['ADMIN']}><ResourceManager cfg={cfg} /></RequireRole>;
}
