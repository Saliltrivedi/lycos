'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Form, Offcanvas, Spinner } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { BsDownload, BsEye, BsTelephone, BsWhatsapp, BsEnvelope, BsTrash } from 'react-icons/bs';
import { api, ApiError, downloadFile, toQuery } from '@/lib/admin-api';
import { formatDateTime, telLink, whatsappLink } from '@/lib/utils';
import { useAdminMutation } from '@/hooks/useAdminList';
import { useDebounce } from '@/hooks/useDebounce';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import DataTable from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/Badges';
import ConfirmModal from '@/components/ui/ConfirmModal';
import type { ApiResponse } from '@/types';

type E = { id: string; name: string; phone: string; email: string | null; message: string | null; status: string; notes: string | null; sourcePage: string | null; createdAt: string; updatedAt: string; course: { id: string; title: string } | null };
const STATUSES = [
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'FOLLOW_UP', label: 'Follow-up' },
  { value: 'CONVERTED', label: 'Converted' },
  { value: 'CLOSED', label: 'Closed' },
];

function Detail({ id, onHide }: { id: string | null; onHide: () => void }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['/admin/enquiries', 'one', id], queryFn: () => api.get<E>(`/admin/enquiries/${id}`).then((r) => r.data), enabled: !!id });
  const [status, setStatus] = useState('NEW');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (q.data) { setStatus(q.data.status); setNotes(q.data.notes ?? ''); } }, [q.data]);
  const dirty = q.data && (status !== q.data.status || notes !== (q.data.notes ?? ''));
  const save = async () => {
    setSaving(true);
    try {
      const res = await api.put(`/admin/enquiries/${id}`, { status, notes: notes || null });
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['/admin/enquiries'] });
    } catch (e) {
      toast.error((e as ApiError).message);
    } finally {
      setSaving(false);
    }
  };
  const e = q.data;
  const wa = e ? whatsappLink(e.phone, `Hello ${e.name}, this is regarding your enquiry${e.course ? ` about ${e.course.title.split(':')[0]}` : ''}.`) : null;
  return (
    <Offcanvas show={!!id} onHide={() => (!dirty || window.confirm('Discard unsaved changes?')) && onHide()} placement="end" style={{ width: 460 }}>
      <Offcanvas.Header closeButton><Offcanvas.Title className="fw-800">Enquiry details</Offcanvas.Title></Offcanvas.Header>
      <Offcanvas.Body>
        {!e ? <Spinner /> : (
          <div className="d-grid gap-3">
            <div>
              <div className="h5 fw-800 mb-1">{e.name}</div>
              <div className="small text-muted">Received {formatDateTime(e.createdAt)}{e.sourcePage && <> · from <code>{e.sourcePage}</code></>}</div>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <a href={telLink(e.phone)} className="btn btn-sm btn-outline-primary"><BsTelephone /> {e.phone}</a>
              {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-whatsapp"><BsWhatsapp /> WhatsApp</a>}
              {e.email && <a href={`mailto:${e.email}`} className="btn btn-sm btn-outline-secondary"><BsEnvelope /> Email</a>}
            </div>
            <dl className="row small mb-0">
              <dt className="col-4 text-muted">Course</dt><dd className="col-8">{e.course?.title ?? 'General enquiry'}</dd>
              <dt className="col-4 text-muted">Email</dt><dd className="col-8 text-break">{e.email ?? '—'}</dd>
            </dl>
            <div>
              <div className="small fw-bold text-muted mb-1">Message</div>
              <div className="p-3 rounded-3 bg-body-tertiary" style={{ whiteSpace: 'pre-wrap' }}>{e.message || <span className="text-muted">No message</span>}</div>
            </div>
            <Form.Group>
              <Form.Label>Status</Form.Label>
              <div className="d-flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <button key={s.value} type="button" className={`btn btn-sm ${status === s.value ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => setStatus(s.value)}>{s.label}</button>
                ))}
              </div>
            </Form.Group>
            <Form.Group>
              <Form.Label htmlFor="enq-notes">Internal notes</Form.Label>
              <Form.Control id="enq-notes" as="textarea" rows={5} value={notes} onChange={(ev) => setNotes(ev.target.value)} placeholder="Call outcome, follow-up date, fee discussed…" />
            </Form.Group>
            <button type="button" className="btn btn-primary" disabled={!dirty || saving} onClick={save}>{saving && <Spinner size="sm" />} Save changes</button>
          </div>
        )}
      </Offcanvas.Body>
    </Offcanvas>
  );
}

export default function EnquiriesPage() {
  const params = useSearchParams();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [courseId, setCourseId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' } | null>(null);
  const [open, setOpen] = useState<string | null>(params.get('open'));
  const [deleting, setDeleting] = useState<string[] | null>(null);
  useEffect(() => setPage(1), [dq, status, courseId, from, to, limit]);

  const filters = { q: dq || undefined, status: status || undefined, courseId: courseId || undefined, from: from || undefined, to: to || undefined };
  const list = useQuery({
    queryKey: ['/admin/enquiries', { page, limit, sort, ...filters }],
    queryFn: () => api.get<E[]>(`/admin/enquiries${toQuery({ page, limit, sort: sort?.key, order: sort?.order, ...filters })}`) as Promise<ApiResponse<E[]> & { statusCounts?: Record<string, number> }>,
    placeholderData: (p) => p,
  });
  const courses = useQuery({ queryKey: ['/admin/courses', 'options'], queryFn: () => api.get<any[]>('/admin/courses?limit=100').then((r) => r.data) });
  const del = useAdminMutation('/admin/enquiries', (ids: string[]) => (ids.length === 1 ? api.delete(`/admin/enquiries/${ids[0]}`) : api.post('/admin/enquiries/bulk-delete', { ids })), { onSuccess: () => setDeleting(null) });
  const counts = list.data?.statusCounts ?? {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <RequireRole roles={['ADMIN']}>
      <PageHeader
        title="Enquiries"
        subtitle="Leads from the contact page, course pages and enquiry pop-ups."
        actions={<button type="button" className="btn btn-outline-secondary" onClick={() => downloadFile(`/admin/enquiries/export${toQuery(filters)}`, 'enquiries.csv').catch((e) => toast.error(e.message))}><BsDownload /> Export CSV</button>}
      />
      <div className="filter-pills mb-3" role="tablist" aria-label="Filter by status">
        <button type="button" role="tab" aria-selected={!status} className={`pill ${!status ? 'active' : ''}`} onClick={() => setStatus('')}>All <span className="count">{total}</span></button>
        {STATUSES.map((s) => (
          <button key={s.value} type="button" role="tab" aria-selected={status === s.value} className={`pill ${status === s.value ? 'active' : ''}`} onClick={() => setStatus(s.value)}>
            {s.label} <span className="count">{counts[s.value] ?? 0}</span>
          </button>
        ))}
      </div>
      <DataTable<E>
        rows={list.data?.data ?? []}
        loading={list.isFetching}
        error={list.isError ? (list.error as Error).message : null}
        onRetry={() => list.refetch()}
        meta={list.data?.meta}
        page={page}
        onPage={setPage}
        limit={limit}
        onLimit={setLimit}
        search={q}
        onSearch={setQ}
        searchPlaceholder="Search name, phone, email…"
        sort={sort}
        onSort={setSort}
        selectable
        onBulkDelete={setDeleting}
        emptyTitle="No enquiries match these filters"
        toolbar={
          <>
            <Form.Select size="sm" style={{ width: 'auto', maxWidth: 220 }} value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label="Course filter">
              <option value="">Course: all</option>
              {courses.data?.map((c) => <option key={c.id} value={c.id}>{c.title.split(':')[0]}</option>)}
            </Form.Select>
            <div className="d-flex align-items-center gap-1 small">
              <Form.Control size="sm" type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" style={{ width: 150 }} />
              <span className="text-muted">to</span>
              <Form.Control size="sm" type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" style={{ width: 150 }} />
            </div>
          </>
        }
        columns={[
          { key: 'name', label: 'Name', sortable: true, render: (r) => <><button type="button" className="btn btn-link p-0 fw-semibold text-reset text-decoration-none" onClick={() => setOpen(r.id)}>{r.name}</button><div className="small text-muted">{r.phone}{r.email && ` · ${r.email}`}</div></> },
          { key: 'course', label: 'Course', render: (r) => <span className="small">{r.course?.title.split(':')[0] ?? <span className="text-muted">General</span>}</span> },
          { key: 'message', label: 'Message', render: (r) => <span className="small text-muted d-inline-block text-truncate" style={{ maxWidth: 240 }}>{r.message}</span> },
          { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
          { key: 'createdAt', label: 'Received', sortable: true, render: (r) => <span className="small text-nowrap">{formatDateTime(r.createdAt)}</span> },
        ]}
        actions={(r) => (
          <>
            <button type="button" className="btn btn-sm btn-light" onClick={() => setOpen(r.id)} aria-label="View" title="View"><BsEye /></button>
            <button type="button" className="btn btn-sm btn-light text-danger" onClick={() => setDeleting([r.id])} aria-label="Delete" title="Delete"><BsTrash /></button>
          </>
        )}
      />
      <Detail id={open} onHide={() => { setOpen(null); if (params.get('open')) router.replace('/admin/enquiries'); }} />
      <ConfirmModal show={!!deleting} title={deleting && deleting.length > 1 ? `Delete ${deleting.length} enquiries?` : 'Delete this enquiry?'} message="This cannot be undone." loading={del.isPending} onCancel={() => setDeleting(null)} onConfirm={() => deleting && del.mutate(deleting)} />
    </RequireRole>
  );
}
