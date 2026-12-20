'use client';

import { useRef, useState } from 'react';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Modal, Nav, ProgressBar, Form } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { BsCloudUpload, BsPlayCircleFill, BsCheckCircleFill, BsXCircleFill } from 'react-icons/bs';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import { Thumb } from '@/components/admin/Badges';
import { ACCEPT_IMAGES, uploadFiles, validateFiles } from '@/components/admin/fields/MediaPicker';
import { api } from '@/lib/admin-api';
import { zs } from '@/lib/admin-schemas';
import { youtubeId } from '@/lib/utils';

type G = { id: string; type: 'IMAGE' | 'VIDEO'; url: string; thumbnail: string | null; title: string | null; caption: string | null; category: { name: string } | null; isActive: boolean; categoryId: string | null };

function BulkUpload({ show, onHide, categories }: { show: boolean; onHide: () => void; categories: { id: string; name: string }[] }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [categoryId, setCategoryId] = useState('');
  const [drag, setDrag] = useState(false);
  const [rows, setRows] = useState<{ name: string; pct: number; state: 'queued' | 'uploading' | 'done' | 'error'; error?: string }[]>([]);
  const busy = rows.some((r) => r.state === 'uploading' || r.state === 'queued');

  const start = async (list: FileList | File[]) => {
    const files = validateFiles(Array.from(list), 'image');
    if (!files.length) return;
    setRows(files.map((f) => ({ name: f.name, pct: 0, state: 'queued' })));
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i]!;
      setRows((r) => r.map((x, j) => (j === i ? { ...x, state: 'uploading' } : x)));
      try {
        const [m] = await uploadFiles([f], 'gallery', (pct) => setRows((r) => r.map((x, j) => (j === i ? { ...x, pct } : x))));
        await api.post('/admin/gallery', {
          type: 'IMAGE', url: m!.url, width: m!.width, height: m!.height, title: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), categoryId: categoryId || null, isActive: true, sortOrder: 0,
        });
        ok++;
        setRows((r) => r.map((x, j) => (j === i ? { ...x, pct: 100, state: 'done' } : x)));
      } catch (e: any) {
        setRows((r) => r.map((x, j) => (j === i ? { ...x, state: 'error', error: e.message } : x)));
      }
    }
    qc.invalidateQueries({ queryKey: ['/admin/gallery'] });
    toast.success(`${ok} of ${files.length} photo(s) added to the gallery`);
  };

  return (
    <Modal show={show} onHide={() => !busy && (setRows([]), onHide())} size="lg" centered>
      <Modal.Header closeButton={!busy}><Modal.Title className="h5 fw-800">Upload photos</Modal.Title></Modal.Header>
      <Modal.Body>
        <Form.Group className="mb-3">
          <Form.Label>Category for these photos</Form.Label>
          <Form.Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} disabled={busy}>
            <option value="">No category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Form.Select>
        </Form.Group>
        <div
          className={`dropzone ${drag ? 'active' : ''}`}
          role="button"
          tabIndex={0}
          onClick={() => !busy && input.current?.click()}
          onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); if (!busy) void start(e.dataTransfer.files); }}
        >
          <BsCloudUpload size={40} className="text-primary mb-2" />
          <div className="fw-bold">Drop photos here or click to choose (up to 20)</div>
          <div className="small text-muted">JPG, PNG, WebP or GIF, max 5 MB each. Images are resized and converted to WebP automatically.</div>
          <input ref={input} type="file" multiple hidden accept={ACCEPT_IMAGES} onChange={(e) => { if (e.target.files) void start(Array.from(e.target.files).slice(0, 20)); e.target.value = ''; }} />
        </div>
        {rows.length > 0 && (
          <ul className="list-unstyled d-grid gap-2 mt-3 mb-0">
            {rows.map((r, i) => (
              <li key={i} className="small">
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-truncate me-2">{r.name}</span>
                  {r.state === 'done' ? <BsCheckCircleFill className="text-success" /> : r.state === 'error' ? <span className="text-danger"><BsXCircleFill /> {r.error}</span> : <span className="text-muted">{r.pct}%</span>}
                </div>
                <ProgressBar now={r.pct} variant={r.state === 'error' ? 'danger' : r.state === 'done' ? 'success' : undefined} style={{ height: 6 }} />
              </li>
            ))}
          </ul>
        )}
      </Modal.Body>
      <Modal.Footer><button type="button" className="btn btn-primary" disabled={busy} onClick={() => { setRows([]); onHide(); }}>Done</button></Modal.Footer>
    </Modal>
  );
}

const itemSchema = z
  .object({
    type: z.enum(['IMAGE', 'VIDEO']),
    imageUrl: z.string().nullable().optional(),
    videoUrl: z.string().trim().nullable().optional(),
    videoFile: z.string().nullable().optional(),
    thumbnail: zs.url(),
    title: zs.opt(150),
    caption: zs.opt(500),
    categoryId: zs.uuidOrEmpty(),
    isActive: z.boolean(),
    sortOrder: zs.int(),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'IMAGE' && !v.imageUrl) ctx.addIssue({ code: 'custom', path: ['imageUrl'], message: 'Upload or choose an image' });
    if (v.type === 'VIDEO' && !v.videoFile && !v.videoUrl) ctx.addIssue({ code: 'custom', path: ['videoUrl'], message: 'Paste a YouTube link or upload a video' });
    if (v.type === 'VIDEO' && v.videoUrl && !v.videoFile && !youtubeId(v.videoUrl) && !/^https?:\/\//.test(v.videoUrl)) ctx.addIssue({ code: 'custom', path: ['videoUrl'], message: 'Enter a valid YouTube URL' });
  });

export default function GalleryAdminPage() {
  const [tab, setTab] = useState('items');
  const [bulk, setBulk] = useState(false);
  const cats = useQuery({ queryKey: ['/admin/gallery-categories', 'options'], queryFn: () => api.get<{ id: string; name: string }[]>('/admin/gallery-categories?limit=100').then((r) => r.data) });
  const catOptions = (cats.data ?? []).map((c) => ({ value: c.id, label: c.name }));

  const items: ResourceConfig<G> = {
    endpoint: '/admin/gallery',
    title: 'Gallery',
    singular: 'Gallery item',
    reorderable: true,
    statusField: 'isActive',
    writeRoles: ['ADMIN', 'EDITOR'],
    deleteRoles: ['ADMIN', 'EDITOR'],
    filters: [
      { key: 'type', label: 'Type', options: [{ value: 'IMAGE', label: 'Images' }, { value: 'VIDEO', label: 'Videos' }] },
      { key: 'categoryId', label: 'Category', options: catOptions },
    ],
    reorderLabel: (r) => <span className="d-flex align-items-center gap-2"><Thumb src={r.type === 'VIDEO' ? r.thumbnail : r.url} /> {r.title}</span>,
    columns: [
      { key: 'url', label: 'Preview', render: (r) => <span className="position-relative d-inline-block"><Thumb src={r.type === 'VIDEO' ? r.thumbnail : r.url} />{r.type === 'VIDEO' && <BsPlayCircleFill className="position-absolute text-white" style={{ left: 18, top: 12 }} />}</span> },
      { key: 'title', label: 'Title', sortable: true, render: (r) => <><div className="fw-semibold">{r.title ?? <span className="text-muted">Untitled</span>}</div><div className="small text-muted">{r.type === 'VIDEO' ? 'Video' : 'Image'}</div></> },
      { key: 'category', label: 'Category', render: (r) => r.category?.name ?? <span className="text-muted">—</span> },
    ],
    schema: itemSchema,
    defaults: { type: 'IMAGE', imageUrl: null, videoUrl: '', videoFile: null, thumbnail: null, title: '', caption: '', categoryId: '', isActive: true, sortOrder: 0 },
    toForm: (r: any) => ({
      ...r,
      categoryId: r.categoryId ?? '',
      imageUrl: r.type === 'IMAGE' ? r.url : null,
      videoUrl: r.type === 'VIDEO' && /^https?:\/\//.test(r.url) ? r.url : '',
      videoFile: r.type === 'VIDEO' && r.url.startsWith('/') ? r.url : null,
    }),
    toPayload: ({ imageUrl, videoUrl, videoFile, ...v }) => ({ ...v, url: v.type === 'IMAGE' ? imageUrl : videoFile || videoUrl }),
    fields: [
      { name: 'type', label: 'Type', type: 'select', col: 4, options: [{ value: 'IMAGE', label: 'Image' }, { value: 'VIDEO', label: 'Video' }] },
      { name: 'categoryId', label: 'Category', type: 'select', col: 4, emptyOption: 'No category', options: catOptions },
      { name: 'sortOrder', label: 'Order', type: 'number', col: 2 },
      { name: 'isActive', label: 'Visible', type: 'switch', col: 2 },
      { name: 'imageUrl', label: 'Image', type: 'image', folder: 'gallery', showIf: (v) => v.type === 'IMAGE' },
      { name: 'videoUrl', label: 'YouTube URL', type: 'text', placeholder: 'https://www.youtube.com/watch?v=…', help: 'Paste a YouTube link, or upload a video file below (max 50 MB).', showIf: (v) => v.type === 'VIDEO' },
      { name: 'videoFile', label: 'Or upload a video', type: 'video', col: 6, folder: 'gallery', showIf: (v) => v.type === 'VIDEO' },
      { name: 'thumbnail', label: 'Video thumbnail (auto for YouTube)', type: 'image', col: 6, folder: 'gallery', showIf: (v) => v.type === 'VIDEO' },
      { name: 'title', label: 'Title', type: 'text' },
      { name: 'caption', label: 'Caption', type: 'textarea', rows: 2 },
    ],
  };

  const categories: ResourceConfig<any> = {
    endpoint: '/admin/gallery-categories',
    title: 'Gallery categories',
    singular: 'Category',
    reorderable: true,
    statusField: 'isActive',
    writeRoles: ['ADMIN', 'EDITOR'],
    deleteRoles: ['ADMIN'],
    columns: [
      { key: 'name', label: 'Name', render: (r) => <><div className="fw-semibold">{r.name}</div><div className="small text-muted">/{r.slug}</div></> },
      { key: 'items', label: 'Items', render: (r) => r._count?.items ?? 0 },
    ],
    schema: z.object({ name: zs.req('Name', 100), slug: z.string().optional(), isActive: z.boolean(), sortOrder: zs.int() }),
    defaults: { name: '', slug: '', isActive: true, sortOrder: 0 },
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true, col: 6 },
      { name: 'slug', label: 'Slug', type: 'slug', slugFrom: 'name', col: 6 },
      { name: 'sortOrder', label: 'Order', type: 'number', col: 6 },
      { name: 'isActive', label: 'Active', type: 'switch', col: 6 },
    ],
  };

  return (
    <RequireRole roles={['ADMIN', 'EDITOR']}>
      <PageHeader
        title="Gallery"
        subtitle="Photos and videos for the gallery page and the home page preview."
        actions={tab === 'items' && <button type="button" className="btn btn-success" onClick={() => setBulk(true)}><BsCloudUpload /> Upload photos</button>}
      />
      <Nav variant="pills" activeKey={tab} onSelect={(k) => setTab(k ?? 'items')} className="mb-3 gap-2">
        <Nav.Item><Nav.Link eventKey="items">Photos & videos</Nav.Link></Nav.Item>
        <Nav.Item><Nav.Link eventKey="categories">Categories</Nav.Link></Nav.Item>
      </Nav>
      {tab === 'items' ? <ResourceManager cfg={items} embedded /> : <ResourceManager cfg={categories} embedded />}
      <BulkUpload show={bulk} onHide={() => setBulk(false)} categories={cats.data ?? []} />
    </RequireRole>
  );
}
