'use client';

import { z } from 'zod';
import { BsPinAngleFill, BsBroadcast } from 'react-icons/bs';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import RequireRole from '@/components/admin/RequireRole';
import { StatusBadge, Thumb } from '@/components/admin/Badges';
import { toDateInput, zs } from '@/lib/admin-schemas';
import { formatDate } from '@/lib/utils';

type A = { id: string; title: string; slug: string; image: string | null; publishDate: string; expiryDate: string | null; isPinned: boolean; showInTicker: boolean; status: string };

const cfg: ResourceConfig<A> = {
  endpoint: '/admin/announcements',
  title: 'Announcements',
  singular: 'Announcement',
  subtitle: 'News and notices. Pinned items appear first; “ticker” items scroll in the top bar.',
  writeRoles: ['ADMIN', 'EDITOR'],
  deleteRoles: ['ADMIN', 'EDITOR'],
  formSize: 'xl',
  filters: [{ key: 'status', label: 'Status', options: [{ value: 'PUBLISHED', label: 'Published' }, { value: 'DRAFT', label: 'Draft' }] }],
  columns: [
    { key: 'image', label: 'Image', render: (r) => <Thumb src={r.image} /> },
    {
      key: 'title',
      label: 'Title',
      sortable: true,
      render: (r) => (
        <>
          <div className="fw-semibold d-flex align-items-center gap-2">
            {r.isPinned && <BsPinAngleFill className="text-warning" title="Pinned" />}
            {r.showInTicker && <BsBroadcast className="text-primary" title="In ticker" />}
            {r.title}
          </div>
          <div className="small text-muted">/{r.slug}</div>
        </>
      ),
    },
    { key: 'publishDate', label: 'Publish date', sortable: true, render: (r) => formatDate(r.publishDate) },
    { key: 'expiryDate', label: 'Expires', render: (r) => (r.expiryDate ? formatDate(r.expiryDate) : <span className="text-muted">Never</span>) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ],
  schema: z.object({
    title: zs.req('Title', 200),
    slug: z.string().trim().max(140).optional(),
    excerpt: zs.opt(400),
    content: z.string().max(100000).nullable().optional(),
    image: zs.url(),
    publishDate: z.string().min(1, 'Publish date is required'),
    expiryDate: z.string().optional().nullable(),
    isPinned: zs.bool(),
    showInTicker: zs.bool(),
    status: z.enum(['DRAFT', 'PUBLISHED']),
  }),
  defaults: { title: '', slug: '', excerpt: '', content: '', image: null, publishDate: new Date().toISOString().slice(0, 10), expiryDate: '', isPinned: false, showInTicker: false, status: 'PUBLISHED' },
  toForm: (r: any) => ({ ...r, publishDate: toDateInput(r.publishDate), expiryDate: toDateInput(r.expiryDate) }),
  toPayload: (v) => ({ ...v, expiryDate: v.expiryDate || null }),
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true, col: 8 },
    { name: 'status', label: 'Status', type: 'select', col: 4, options: [{ value: 'PUBLISHED', label: 'Published' }, { value: 'DRAFT', label: 'Draft' }] },
    { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', col: 8, help: 'Leave empty to generate from the title.' },
    { name: 'publishDate', label: 'Publish date', type: 'date', col: 2, required: true },
    { name: 'expiryDate', label: 'Expiry date', type: 'date', col: 2 },
    { name: 'excerpt', label: 'Short summary', type: 'textarea', rows: 2 },
    { name: 'image', label: 'Cover image', type: 'image', col: 5, folder: 'announcements' },
    { name: 'isPinned', label: 'Pin to top', type: 'switch', col: 3 },
    { name: 'showInTicker', label: 'Show in top-bar ticker', type: 'switch', col: 4 },
    { name: 'content', label: 'Content', type: 'richtext' },
  ],
};

export default function Page() {
  return <RequireRole roles={['ADMIN', 'EDITOR']}><ResourceManager cfg={cfg} /></RequireRole>;
}
