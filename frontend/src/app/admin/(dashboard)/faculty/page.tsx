'use client';

import { z } from 'zod';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import RequireRole from '@/components/admin/RequireRole';
import { Thumb } from '@/components/admin/Badges';
import { zs } from '@/lib/admin-schemas';

type Faculty = { id: string; name: string; photo: string | null; designation: string; qualification: string | null; experience: string | null; isActive: boolean };

const cfg: ResourceConfig<Faculty> = {
  endpoint: '/admin/faculty',
  title: 'Faculty & Team',
  singular: 'Faculty member',
  subtitle: 'Shown on the About Us page.',
  reorderable: true,
  statusField: 'isActive',
  writeRoles: ['ADMIN'],
  deleteRoles: ['ADMIN'],
  searchPlaceholder: 'Search by name or designation…',
  columns: [
    { key: 'photo', label: 'Photo', render: (r) => <Thumb src={r.photo} round /> },
    { key: 'name', label: 'Name', sortable: true, render: (r) => <><div className="fw-semibold">{r.name}</div><div className="small text-muted">{r.designation}</div></> },
    { key: 'qualification', label: 'Qualification' },
    { key: 'experience', label: 'Experience' },
  ],
  schema: z.object({
    name: zs.req('Name', 100),
    photo: zs.url(),
    designation: zs.req('Designation', 100),
    qualification: zs.opt(200),
    experience: zs.opt(100),
    bio: zs.opt(1000),
    facebook: zs.url(),
    linkedin: zs.url(),
    twitter: zs.url(),
    instagram: zs.url(),
    isActive: zs.bool(),
    sortOrder: zs.int(),
  }),
  defaults: { name: '', photo: null, designation: '', qualification: '', experience: '', bio: '', facebook: '', linkedin: '', twitter: '', instagram: '', isActive: true, sortOrder: 0 },
  fields: [
    { name: 'photo', label: 'Photo (square)', type: 'image', col: 4, square: true, folder: 'faculty' },
    { name: 'name', label: 'Name', type: 'text', required: true, col: 8 },
    { name: 'designation', label: 'Designation', type: 'text', required: true, col: 6 },
    { name: 'qualification', label: 'Qualification', type: 'text', col: 6 },
    { name: 'experience', label: 'Experience', type: 'text', col: 6, placeholder: '10+ years' },
    { name: 'sortOrder', label: 'Display order', type: 'number', col: 3 },
    { name: 'isActive', label: 'Show on website', type: 'switch', col: 3 },
    { name: 'bio', label: 'Short bio', type: 'textarea' },
    { name: 'social', label: 'Social links', type: 'heading' },
    { name: 'facebook', label: 'Facebook', type: 'text', col: 6 },
    { name: 'linkedin', label: 'LinkedIn', type: 'text', col: 6 },
    { name: 'twitter', label: 'X / Twitter', type: 'text', col: 6 },
    { name: 'instagram', label: 'Instagram', type: 'text', col: 6 },
  ],
};

export default function Page() {
  return <RequireRole roles={['ADMIN']}><ResourceManager cfg={cfg} /></RequireRole>;
}
