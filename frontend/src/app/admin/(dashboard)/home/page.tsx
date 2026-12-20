'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Form, Modal, Spinner } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { BsPencilSquare, BsBarChart, BsStars, BsImages } from 'react-icons/bs';
import { api, ApiError } from '@/lib/admin-api';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import { SortableList } from '@/components/admin/ReorderModal';
import FormField, { type FieldDef } from '@/components/admin/fields/FormField';
import { confirmDiscard, useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import { Skeleton } from '@/components/ui/Skeleton';

interface Section {
  id: string;
  key: string;
  eyebrow: string | null;
  title: string | null;
  subtitle: string | null;
  content: Record<string, any> | null;
  isEnabled: boolean;
  sortOrder: number;
}

const META: Record<string, { name: string; desc: string; link?: { href: string; label: string; icon: React.ReactNode }; content?: FieldDef[] }> = {
  hero: { name: 'Hero slider', desc: 'Full-screen banner slider.', link: { href: '/admin/banners', label: 'Manage banners', icon: <BsImages /> }, content: [
    { name: 'content.glassTitle', label: 'Counselling card title', type: 'text', col: 6 },
    { name: 'content.glassText', label: 'Counselling card text', type: 'text', col: 6 },
  ] },
  intro: { name: 'Institute introduction', desc: 'Image + text + Read more link.', content: [
    { name: 'content.image', label: 'Image', type: 'image', col: 6, folder: 'home' },
    { name: 'content.badgeValue', label: 'Badge value', type: 'text', col: 3, placeholder: '20+' },
    { name: 'content.badgeLabel', label: 'Badge label', type: 'text', col: 3, placeholder: 'Years of excellence' },
    { name: 'content.buttonText', label: 'Button text', type: 'text', col: 6 },
    { name: 'content.buttonLink', label: 'Button link', type: 'text', col: 6 },
    { name: 'content.body', label: 'Body text', type: 'richtext' },
  ] },
  featuredCourses: { name: 'Featured courses', desc: 'Courses marked “Featured”.', link: { href: '/admin/courses', label: 'Manage courses', icon: <BsStars /> }, content: [{ name: 'content.limit', label: 'Number of courses to show', type: 'number', col: 4 }] },
  whyChooseUs: { name: 'Why choose us', desc: 'Feature cards grid.', link: { href: '/admin/home/why-choose-us', label: 'Manage items', icon: <BsStars /> } },
  statistics: { name: 'Statistics', desc: 'Animated counters.', link: { href: '/admin/home/statistics', label: 'Manage counters', icon: <BsBarChart /> } },
  testimonials: { name: 'Testimonials', desc: 'Student reviews slider.', link: { href: '/admin/testimonials', label: 'Manage testimonials', icon: <BsStars /> } },
  announcements: { name: 'Latest announcements', desc: 'Three most recent announcements.', link: { href: '/admin/announcements', label: 'Manage announcements', icon: <BsStars /> } },
  gallery: { name: 'Gallery preview', desc: 'Latest gallery photos.', link: { href: '/admin/gallery', label: 'Manage gallery', icon: <BsImages /> }, content: [{ name: 'content.limit', label: 'Number of photos (max 8 shown)', type: 'number', col: 4 }] },
  cta: { name: 'Call-to-action banner', desc: 'Admission & enquiry buttons.', content: [
    { name: 'content.primaryText', label: 'Primary button text', type: 'text', col: 6 },
    { name: 'content.secondaryText', label: 'Secondary button text', type: 'text', col: 6 },
  ] },
  enquiry: { name: 'Enquiry form', desc: 'Contact details + enquiry form.' },
};

function SectionEditor({ section, onClose }: { section: Section; onClose: () => void }) {
  const qc = useQueryClient();
  const meta = META[section.key];
  const { register, control, handleSubmit, setValue, watch, formState: { errors, isDirty, isSubmitting } } = useForm({ defaultValues: { eyebrow: section.eyebrow ?? '', title: section.title ?? '', subtitle: section.subtitle ?? '', content: section.content ?? {} } });
  useUnsavedChanges(isDirty);
  const values = watch();
  const submit = handleSubmit(async (v) => {
    try {
      const content = { ...(v.content ?? {}) };
      if ('limit' in content) content.limit = Number(content.limit) || null;
      const res = await api.put(`/admin/home-sections/${section.id}`, { eyebrow: v.eyebrow || null, title: v.title || null, subtitle: v.subtitle || null, content });
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['home-sections'] });
      onClose();
    } catch (e) {
      toast.error((e as ApiError).message);
    }
  });
  const fields: FieldDef[] = [
    { name: 'eyebrow', label: 'Eyebrow label', type: 'text', col: 4, placeholder: 'OUR COURSES' },
    { name: 'title', label: 'Heading', type: 'text', col: 8 },
    { name: 'subtitle', label: 'Subheading', type: 'textarea', rows: 2 },
    ...(meta?.content ?? []),
  ];
  return (
    <Modal show onHide={() => (!isDirty || confirmDiscard()) && onClose()} size="lg" centered scrollable backdrop="static">
      <Form onSubmit={submit} className="d-flex flex-column" style={{ maxHeight: 'calc(100vh - 3.5rem)' }}>
        <Modal.Header closeButton><Modal.Title className="h5 fw-800">{meta?.name ?? section.key}</Modal.Title></Modal.Header>
        <Modal.Body>
          <div className="row g-3">
            {fields.map((f) => <FormField key={f.name} field={f} control={control} register={register} errors={errors} setValue={setValue} values={values} />)}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button type="button" className="btn btn-light" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner size="sm" />} Save section</button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default function HomeSectionsPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['home-sections'], queryFn: () => api.get<Section[]>('/admin/home-sections?limit=50').then((r) => r.data) });
  const [items, setItems] = useState<Section[]>([]);
  const [dirtyOrder, setDirtyOrder] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Section | null>(null);
  useEffect(() => { if (q.data) { setItems(q.data); setDirtyOrder(false); } }, [q.data]);

  const toggle = async (s: Section) => {
    if (s.isEnabled && !window.confirm(`Hide the “${META[s.key]?.name ?? s.key}” section from the home page?`)) return;
    try {
      await api.patch(`/admin/home-sections/${s.id}/status`, { isEnabled: !s.isEnabled });
      toast.success(s.isEnabled ? 'Section hidden' : 'Section enabled');
      qc.invalidateQueries({ queryKey: ['home-sections'] });
    } catch (e) {
      toast.error((e as ApiError).message);
    }
  };
  const saveOrder = async () => {
    setSaving(true);
    try {
      await api.patch('/admin/home-sections/reorder', { ids: items.map((i) => i.id) });
      toast.success('Section order saved');
      qc.invalidateQueries({ queryKey: ['home-sections'] });
    } catch (e) {
      toast.error((e as ApiError).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <RequireRole roles={['ADMIN']}>
      <PageHeader
        title="Home Page"
        subtitle="Turn sections on or off, drag to reorder, and edit each section’s headings and content."
        actions={dirtyOrder && <button type="button" className="btn btn-primary" onClick={saveOrder} disabled={saving}>{saving && <Spinner size="sm" />} Save order</button>}
      />
      <div className="admin-card">
        <div className="admin-card-body">
          {q.isLoading ? (
            <div className="d-grid gap-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} height={56} />)}</div>
          ) : (
            <SortableList
              items={items}
              onChange={(next) => { setItems(next); setDirtyOrder(true); }}
              render={(s) => {
                const meta = META[s.key];
                return (
                  <div className="d-flex flex-wrap align-items-center gap-3 flex-grow-1">
                    <div className="flex-grow-1 min-w-0">
                      <div className="fw-bold">{meta?.name ?? s.key} {!s.isEnabled && <span className="badge-soft bg-inactive ms-1">Hidden</span>}</div>
                      <div className="small text-muted text-truncate">{s.title ?? meta?.desc}</div>
                    </div>
                    {meta?.link && <Link href={meta.link.href} className="btn btn-sm btn-light">{meta.link.icon} {meta.link.label}</Link>}
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditing(s)}><BsPencilSquare /> Edit</button>
                    <Form.Check type="switch" checked={s.isEnabled} onChange={() => toggle(s)} aria-label={`Show ${meta?.name ?? s.key}`} />
                  </div>
                );
              }}
            />
          )}
        </div>
      </div>
      {editing && <SectionEditor section={editing} onClose={() => setEditing(null)} />}
    </RequireRole>
  );
}
