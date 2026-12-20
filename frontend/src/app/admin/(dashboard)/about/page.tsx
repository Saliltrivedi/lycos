'use client';

import { useState } from 'react';
import { z } from 'zod';
import { Nav } from 'react-bootstrap';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import SingletonForm from '@/components/admin/SingletonForm';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import { Thumb } from '@/components/admin/Badges';
import { DynamicIcon } from '@/lib/icons';
import { zs } from '@/lib/admin-schemas';
import type { FieldDef } from '@/components/admin/fields/FormField';

const schema = z.object({
  introTitle: zs.opt(200), introContent: z.string().nullable().optional(), introImage: zs.url(),
  historyTitle: zs.opt(200), historyContent: z.string().nullable().optional(), historyImage: zs.url(),
  mission: zs.opt(2000), vision: zs.opt(2000),
  directorName: zs.opt(100), directorDesignation: zs.opt(100), directorPhoto: zs.url(), directorMessage: z.string().nullable().optional(),
});

const fields: FieldDef[] = [
  { name: 'h1', label: 'Introduction', type: 'heading' },
  { name: 'introTitle', label: 'Page title / intro heading', type: 'text' },
  { name: 'introImage', label: 'Intro image', type: 'image', col: 5, folder: 'about' },
  { name: 'introContent', label: 'Introduction text', type: 'richtext' },
  { name: 'h2', label: 'Mission & vision', type: 'heading' },
  { name: 'mission', label: 'Mission', type: 'textarea', col: 6, rows: 4 },
  { name: 'vision', label: 'Vision', type: 'textarea', col: 6, rows: 4 },
  { name: 'h3', label: 'History', type: 'heading' },
  { name: 'historyTitle', label: 'History heading', type: 'text' },
  { name: 'historyImage', label: 'History image', type: 'image', col: 5, folder: 'about' },
  { name: 'historyContent', label: 'History text', type: 'richtext' },
  { name: 'h4', label: 'Director’s message', type: 'heading' },
  { name: 'directorPhoto', label: 'Photo', type: 'image', col: 4, square: true, folder: 'about' },
  { name: 'directorName', label: 'Name', type: 'text', col: 4 },
  { name: 'directorDesignation', label: 'Designation', type: 'text', col: 4 },
  { name: 'directorMessage', label: 'Message', type: 'richtext' },
];

const nullify = (d: any) => Object.fromEntries(Object.keys(schema.shape).map((k) => [k, d?.[k] ?? '']));

const achievements: ResourceConfig<any> = {
  endpoint: '/admin/achievements', title: 'Achievements', singular: 'Achievement', reorderable: true, statusField: 'isActive', writeRoles: ['ADMIN'], deleteRoles: ['ADMIN'],
  columns: [
    { key: 'year', label: 'Year', render: (r) => <span className="fw-bold text-primary">{r.year}</span> },
    { key: 'title', label: 'Title', render: (r) => <span className="d-flex align-items-center gap-2"><DynamicIcon name={r.icon} size={16} /> <span className="fw-semibold">{r.title}</span></span> },
    { key: 'description', label: 'Description', render: (r) => <span className="small text-muted">{r.description}</span> },
  ],
  schema: z.object({ year: zs.opt(20), title: zs.req('Title', 150), description: zs.opt(500), icon: zs.opt(60), isActive: zs.bool(), sortOrder: zs.int() }),
  defaults: { year: '', title: '', description: '', icon: 'BsTrophy', isActive: true, sortOrder: 0 },
  fields: [
    { name: 'year', label: 'Year', type: 'text', col: 3 },
    { name: 'title', label: 'Title', type: 'text', col: 9, required: true },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'icon', label: 'Icon', type: 'icon' },
    { name: 'sortOrder', label: 'Order', type: 'number', col: 6 },
    { name: 'isActive', label: 'Show', type: 'switch', col: 6 },
  ],
};

const facilities: ResourceConfig<any> = {
  endpoint: '/admin/facilities', title: 'Facilities', singular: 'Facility', reorderable: true, statusField: 'isActive', writeRoles: ['ADMIN'], deleteRoles: ['ADMIN'],
  columns: [
    { key: 'image', label: 'Image', render: (r) => <Thumb src={r.image} /> },
    { key: 'title', label: 'Title', render: (r) => <span className="fw-semibold">{r.title}</span> },
    { key: 'description', label: 'Description', render: (r) => <span className="small text-muted">{r.description}</span> },
  ],
  schema: z.object({ title: zs.req('Title', 150), description: zs.opt(500), image: zs.url(), isActive: zs.bool(), sortOrder: zs.int() }),
  defaults: { title: '', description: '', image: null, isActive: true, sortOrder: 0 },
  fields: [
    { name: 'image', label: 'Image', type: 'image', col: 5, folder: 'about' },
    { name: 'title', label: 'Title', type: 'text', col: 7, required: true },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'sortOrder', label: 'Order', type: 'number', col: 6 },
    { name: 'isActive', label: 'Show', type: 'switch', col: 6 },
  ],
};

export default function AboutAdminPage() {
  const [tab, setTab] = useState('content');
  return (
    <RequireRole roles={['ADMIN']}>
      <PageHeader title="About Us" subtitle="Content for the About Us page. Faculty are managed under Faculty." />
      <Nav variant="pills" activeKey={tab} onSelect={(k) => setTab(k ?? 'content')} className="mb-3 gap-2">
        <Nav.Item><Nav.Link eventKey="content">Page content</Nav.Link></Nav.Item>
        <Nav.Item><Nav.Link eventKey="achievements">Achievements</Nav.Link></Nav.Item>
        <Nav.Item><Nav.Link eventKey="facilities">Infrastructure & facilities</Nav.Link></Nav.Item>
      </Nav>
      {tab === 'content' && <SingletonForm endpoint="/admin/about" schema={schema} fields={fields} toForm={nullify} />}
      {tab === 'achievements' && <ResourceManager cfg={achievements} embedded />}
      {tab === 'facilities' && <ResourceManager cfg={facilities} embedded />}
    </RequireRole>
  );
}
