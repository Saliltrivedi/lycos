'use client';

import { useRef, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Modal, Spinner, Tab, Tabs, Form, ProgressBar } from 'react-bootstrap';
import { BsCloudUpload, BsSearch, BsPlayCircle } from 'react-icons/bs';
import toast from 'react-hot-toast';
import { api, toQuery } from '@/lib/admin-api';
import { useDebounce } from '@/hooks/useDebounce';

export interface MediaItem {
  id: string;
  url: string;
  originalName: string | null;
  mimeType: string;
  width: number | null;
  height: number | null;
  size: number;
  alt: string | null;
  createdAt: string;
  variants?: Record<string, string> | null;
}

/** Upload files with progress (XHR so we can report upload progress). */
export function uploadFiles(files: File[], folder: string, onProgress?: (pct: number) => void): Promise<MediaItem[]> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    form.append('folder', folder);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/v1/admin/uploads');
    xhr.withCredentials = true;
    const csrf = document.cookie.split('; ').find((c) => c.startsWith('csrf_token='))?.split('=')[1];
    if (csrf) xhr.setRequestHeader('X-CSRF-Token', decodeURIComponent(csrf));
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      const json = JSON.parse(xhr.responseText || '{}');
      if (xhr.status >= 200 && xhr.status < 300 && json.success) resolve(json.data);
      else reject(new Error(json.message || 'Upload failed'));
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(form);
  });
}

export const ACCEPT_IMAGES = 'image/jpeg,image/png,image/webp,image/gif,image/avif';
export const ACCEPT_VIDEOS = 'video/mp4,video/webm,video/quicktime';

export function validateFiles(files: File[], kind: 'image' | 'video' | 'any') {
  const ok: File[] = [];
  for (const f of files) {
    const isImg = f.type.startsWith('image/') && f.type !== 'image/svg+xml';
    const isVid = f.type.startsWith('video/');
    if ((kind === 'image' && !isImg) || (kind === 'video' && !isVid) || (kind === 'any' && !isImg && !isVid)) {
      toast.error(`${f.name}: unsupported file type`);
      continue;
    }
    if (isImg && f.size > 5 * 1024 * 1024) {
      toast.error(`${f.name}: images must be under 5 MB`);
      continue;
    }
    if (isVid && f.size > 50 * 1024 * 1024) {
      toast.error(`${f.name}: videos must be under 50 MB`);
      continue;
    }
    ok.push(f);
  }
  return ok;
}

export default function MediaPicker({
  show,
  onHide,
  onSelect,
  kind = 'image',
  folder = 'general',
}: {
  show: boolean;
  onHide: () => void;
  onSelect: (m: MediaItem) => void;
  kind?: 'image' | 'video' | 'any';
  folder?: string;
}) {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [tab, setTab] = useState<string>('library');
  const [progress, setProgress] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const list = useInfiniteQuery({
    queryKey: ['/admin/media', 'picker', dq, kind],
    queryFn: ({ pageParam }) => api.get<MediaItem[]>(`/admin/media${toQuery({ page: pageParam, limit: 24, q: dq, type: kind === 'any' ? undefined : kind })}`),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta && last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled: show,
  });
  const items = list.data?.pages.flatMap((p) => p.data) ?? [];

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = validateFiles(Array.from(fileList), kind);
    if (!files.length) return;
    try {
      setProgress(0);
      const uploaded = await uploadFiles(files.slice(0, 1), folder, setProgress);
      qc.invalidateQueries({ queryKey: ['/admin/media'] });
      toast.success('Uploaded');
      onSelect(uploaded[0]!);
      onHide();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setProgress(null);
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="xl" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="h5 fw-800">Media library</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Tabs activeKey={tab} onSelect={(k) => setTab(k ?? 'library')} className="mb-3">
          <Tab eventKey="library" title="Choose existing">
            <div className="position-relative mb-3" style={{ maxWidth: 360 }}>
              <BsSearch className="position-absolute text-muted" style={{ left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <Form.Control placeholder="Search files…" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 36 }} aria-label="Search media" />
            </div>
            {list.isLoading ? (
              <div className="text-center py-5"><Spinner /></div>
            ) : items.length === 0 ? (
              <p className="text-muted text-center py-5">No files yet. Upload one in the next tab.</p>
            ) : (
              <div className="media-grid">
                {items.map((m) => (
                  <button key={m.id} type="button" className="media-item" onClick={() => { onSelect(m); onHide(); }} title={m.originalName ?? ''}>
                    {m.mimeType.startsWith('video/') ? (
                      <span className="d-grid h-100" style={{ placeItems: 'center' }}><BsPlayCircle size={36} /></span>
                    ) : (
                      <img src={m.variants?.['400'] ?? m.url} alt={m.alt ?? ''} loading="lazy" />
                    )}
                    <span className="media-meta">{m.originalName}</span>
                  </button>
                ))}
              </div>
            )}
            {list.hasNextPage && (
              <div className="text-center mt-3">
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>
                  {list.isFetchingNextPage && <Spinner size="sm" />} Load more
                </button>
              </div>
            )}
          </Tab>
          <Tab eventKey="upload" title="Upload new">
            <div
              className={`dropzone ${drag ? 'active' : ''}`}
              onClick={() => input.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); void handleFiles(e.dataTransfer.files); }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
            >
              <BsCloudUpload size={40} className="text-primary mb-2" />
              <div className="fw-bold">Drop a file here or click to browse</div>
              <div className="small text-muted">
                {kind === 'video' ? 'MP4/WebM up to 50 MB' : 'JPG, PNG, WebP, GIF up to 5 MB, auto-optimised to WebP'}
              </div>
              <input ref={input} type="file" hidden accept={kind === 'video' ? ACCEPT_VIDEOS : kind === 'any' ? `${ACCEPT_IMAGES},${ACCEPT_VIDEOS}` : ACCEPT_IMAGES} onChange={(e) => e.target.files && handleFiles(e.target.files)} />
            </div>
            {progress !== null && <ProgressBar now={progress} label={`${progress}%`} className="mt-3" animated />}
          </Tab>
        </Tabs>
      </Modal.Body>
    </Modal>
  );
}
