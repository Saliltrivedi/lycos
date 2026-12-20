'use client';

import { z } from 'zod';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import RequireRole from '@/components/admin/RequireRole';
import { Thumb } from '@/components/admin/Badges';
import { zs } from '@/lib/admin-schemas';

type Banner = { id: string; image: string; heading: string; subheading: string | null; button1Text: string | null; sortOrder: number; isActive: boolean };

const cfg: ResourceConfig<Banner> = {
  endpoint: '/admin/banners',
  title: 'Banners',
  singular: 'Banner',
  subtitle: 'Hero slider on the home page. Drag to change the order of slides.',
  reorderable: true,
  statusField: 'isActive',
  writeRoles: ['ADMIN'],
  deleteRoles: ['ADMIN'],
  formSize: 'xl',
  reorderLabel: (r) => (
    <span className="d-flex align-items-center gap-2">
      <Thumb src={r.image} /> <span className="fw-semibold">{r.heading}</span>
    </span>
  ),
  columns: [
    { key: 'image', label: 'Image', render: (r) => <Thumb src={r.image} /> },
    { key: 'heading', label: 'Heading', render: (r) => <><div className="fw-semibold">{r.heading}</div><div className="small text-muted">{r.subheading}</div></> },
    { key: 'button1Text', label: 'Primary button' },
    { key: 'sortOrder', label: 'Order', sortable: true },
  ],
  schema: z.object({
    image: zs.req('Desktop image', 1000),
    mobileImage: zs.url(),
    heading: zs.req('Heading', 150),
    subheading: zs.opt(200),
    description: zs.opt(500),
    button1Text: zs.opt(40),
    button1Link: zs.link('Button 1 link'),
    button2Text: zs.opt(40),
    button2Link: zs.link('Button 2 link'),
    overlayColor: zs.opt(60),
    isActive: zs.bool(),
    sortOrder: zs.int(),
  }),
  defaults: { image: '', mobileImage: null, heading: '', subheading: '', description: '', button1Text: 'Explore Courses', button1Link: '/courses', button2Text: 'Enquire Now', button2Link: '#enquire', overlayColor: 'rgba(15,12,50,0.55)', isActive: true, sortOrder: 0 },
  fields: [
    { name: 'image', label: 'Desktop image (1920×900 recommended)', type: 'image', col: 7, required: true, folder: 'banners' },
    { name: 'mobileImage', label: 'Mobile image (optional, 800×1000)', type: 'image', col: 5, folder: 'banners' },
    { name: 'heading', label: 'Heading', type: 'text', required: true },
    { name: 'subheading', label: 'Subheading (pill above the heading)', type: 'text', col: 6 },
    { name: 'overlayColor', label: 'Overlay colour', type: 'text', col: 6, help: 'CSS colour, e.g. rgba(15,12,50,0.55)' },
    { name: 'description', label: 'Description', type: 'textarea', rows: 2 },
    { name: 'button1Text', label: 'Button 1 text', type: 'text', col: 3 },
    { name: 'button1Link', label: 'Button 1 link', type: 'text', col: 3, help: '/courses, https://…, or #enquire to open the enquiry form' },
    { name: 'button2Text', label: 'Button 2 text', type: 'text', col: 3 },
    { name: 'button2Link', label: 'Button 2 link', type: 'text', col: 3 },
    { name: 'sortOrder', label: 'Display order', type: 'number', col: 3 },
    { name: 'isActive', label: 'Show on website', type: 'switch', col: 3 },
  ],
};

export default function BannersPage() {
  return (
    <RequireRole roles={['ADMIN']}>
      <ResourceManager cfg={cfg} />
    </RequireRole>
  );
}
