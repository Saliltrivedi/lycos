'use client';

import { useRef, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Form, Modal, ProgressBar, Spinner } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { BsCloudUpload, BsSearch, BsClipboard, BsTrash, BsPlayCircleFill } from 'react-icons/bs';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import { useAuth } from '@/components/admin/AuthContext';
import ConfirmModal from '@/components/ui/ConfirmModal';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { ACCEPT_IMAGES, ACCEPT_VIDEOS, type MediaItem, uploadFiles, validateFiles } from '@/components/admin/fields/MediaPicker';
import { api, ApiError, toQuery } from '@/lib/admin-api';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDateTime } from '@/lib/utils';

const size = (b: number) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

function Detail({ item, onHide, onDeleted }: { item: MediaItem | null; onHide: () => void; onDeleted: () => void }) {
  const qc = useQueryClient();
  const { can } = useAuth();
  const [alt, setAlt] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!item) return null;
  const abs = typeof window !== 'undefined' ? new URL(item.url, window.location.origin).toString() : item.url;
  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/admin/media/${item.id}`, { alt: alt || null });
      toast.success('Alt text saved');
      qc.invalidateQueries({ queryKey: ['/admin/media'] });
    } catch (e) {
      toast.error((e as ApiError).message);
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/admin/media/${item.id}`);
      toast.success('File deleted');
      qc.invalidateQueries({ queryKey: ['/admin/media'] });
      setConfirm(false);
      onDeleted();
    } catch (e) {
      toast.error((e as ApiError).message);
    } finally {
      setDeleting(false);
    }
  };
  const isVideo = item.mimeType.startsWith('video/');
  return (
    <>
      <Modal show onHide={onHide} onShow={() => setAlt(item.alt ?? '')} size="lg" centered>
        <Modal.Header closeButton><Modal.Title className="h6 fw-800 text-truncate">{item.originalName ?? 'File'}</Modal.Title></Modal.Header>
        <Modal.Body>
          <div className="row g-4">
            <div className="col-md-7">
              {isVideo ? <video src={item.url} controls className="w-100 rounded-3 bg-dark" /> : <img src={item.variants?.md ?? item.url} alt={item.alt ?? ''} className="w-100 rounded-3 border" style={{ objectFit: 'contain', maxHeight: 360, background: '#f1f5f9' }} />}
            </div>
            <div className="col-md-5 d-grid gap-3 align-content-start">
              <dl className="row small mb-0">
                <dt className="col-5 text-muted">Type</dt><dd className="col-7">{item.mimeType}</dd>
                {item.width && <><dt className="col-5 text-muted">Dimensions</dt><dd className="col-7">{item.width}×{item.height}</dd></>}
                <dt className="col-5 text-muted">Size</dt><dd className="col-7">{size(item.size)}</dd>
                <dt className="col-5 text-muted">Uploaded</dt><dd className="col-7">{formatDateTime(item.createdAt)}</dd>
              </dl>
              <div className="input-group input-group-sm">
                <input className="form-control" readOnly value={abs} aria-label="File URL" />
                <button type="button" className="btn btn-outline-secondary" onClick={() => navigator.clipboard.writeText(abs).then(() => toast.success('URL copied'))} aria-label="Copy URL"><BsClipboard /></button>
              </div>
              {!isVideo && (
                <Form.Group>
                  <Form.Label htmlFor="media-alt">Alt text (for accessibility & SEO)</Form.Label>
                  <Form.Control id="media-alt" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={255} placeholder="Describe the image" />
                  <button type="button" className="btn btn-sm btn-primary mt-2" onClick={save} disabled={saving || alt === (item.alt ?? '')}>{saving && <Spinner size="sm" />} Save alt text</button>
                </Form.Group>
              )}
            </div>
          </div>
        </Modal.Body>
        {can(['ADMIN']) && (
          <Modal.Footer className="justify-content-start">
            <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setConfirm(true)}><BsTrash /> Delete file</button>
            <span className="small text-muted">Pages still using this file will show a broken image.</span>
          </Modal.Footer>
        )}
      </Modal>
      <ConfirmModal show={confirm} title="Delete this file permanently?" message="Anything that still uses this file will lose its image. This cannot be undone." loading={deleting} onCancel={() => setConfirm(false)} onConfirm={remove} />
    </>
  );
}

export default function MediaLibraryPage() {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [type, setType] = useState('');
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const list = useInfiniteQuery({
    queryKey: ['/admin/media', 'library', dq, type],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<MediaItem[]>(`/admin/media${toQuery({ page: pageParam, limit: 30, q: dq || undefined, type: type || undefined })}`),
    getNextPageParam: (last) => (last.meta && last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
  });
  const items = list.data?.pages.flatMap((p) => p.data) ?? [];
  const total = list.data?.pages[0]?.meta?.total ?? 0;

  const upload = async (files: File[]) => {
    const valid = validateFiles(files, 'any');
    if (!valid.length) return;
    setProgress(0);
    try {
      const res = await uploadFiles(valid, 'library', setProgress);
      toast.success(`${res.length} file(s) uploaded`);
      qc.invalidateQueries({ queryKey: ['/admin/media'] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setProgress(null);
    }
  };

  return (
    <RequireRole>
      <PageHeader
        title="Media library"
        subtitle="Every uploaded image and video. Images are stored as optimised WebP in three sizes."
        actions={<button type="button" className="btn btn-success" onClick={() => input.current?.click()} disabled={progress !== null}><BsCloudUpload /> Upload</button>}
      />
      <input ref={input} type="file" hidden multiple accept={`${ACCEPT_IMAGES},${ACCEPT_VIDEOS}`} onChange={(e) => { if (e.target.files) void upload(Array.from(e.target.files)); e.target.value = ''; }} />
      {progress !== null && <ProgressBar now={progress} label={`${progress}%`} className="mb-3" animated />}
      <div className="admin-card">
        <div className="admin-card-body">
          <div className="d-flex flex-wrap gap-2 mb-3 align-items-center">
            <div className="input-group" style={{ maxWidth: 320 }}>
              <span className="input-group-text"><BsSearch /></span>
              <Form.Control value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search file name or alt text" aria-label="Search media" />
            </div>
            <Form.Select style={{ width: 'auto' }} value={type} onChange={(e) => setType(e.target.value)} aria-label="Type filter">
              <option value="">All files</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
            </Form.Select>
            <span className="small text-muted ms-auto">{total} file(s)</span>
          </div>
          {list.isLoading ? (
            <div className="media-grid">{Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} height={130} />)}</div>
          ) : list.isError ? (
            <EmptyState title="Could not load media" message={(list.error as Error).message} action={<button type="button" className="btn btn-primary" onClick={() => list.refetch()}>Retry</button>} />
          ) : items.length === 0 ? (
            <EmptyState title="No files yet" message={dq || type ? 'Try a different search.' : 'Upload images or videos to reuse them anywhere on the site.'} />
          ) : (
            <>
              <div className="media-grid">
                {items.map((m) => (
                  <button key={m.id} type="button" className="media-tile" onClick={() => setSelected(m)} title={m.originalName ?? ''}>
                    {m.mimeType.startsWith('video/') ? (
                      <span className="d-flex align-items-center justify-content-center h-100 bg-dark text-white"><BsPlayCircleFill size={32} /></span>
                    ) : (
                      <img src={m.variants?.sm ?? m.url} alt={m.alt ?? ''} loading="lazy" />
                    )}
                  </button>
                ))}
              </div>
              {list.hasNextPage && (
                <div className="text-center mt-3">
                  <button type="button" className="btn btn-outline-primary" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>{list.isFetchingNextPage && <Spinner size="sm" />} Load more</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <Detail key={selected?.id} item={selected} onHide={() => setSelected(null)} onDeleted={() => setSelected(null)} />
    </RequireRole>
  );
}
