'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Form } from 'react-bootstrap';
import { BsArrowDownUp, BsPencilSquare, BsPlusLg, BsStar, BsStarFill, BsTrash, BsBoxArrowUpRight } from 'react-icons/bs';
import { api } from '@/lib/admin-api';
import { formatINR } from '@/lib/utils';
import { useAdminList, useAdminMutation } from '@/hooks/useAdminList';
import { useDebounce } from '@/hooks/useDebounce';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import DataTable from '@/components/admin/DataTable';
import ReorderModal from '@/components/admin/ReorderModal';
import { StatusBadge, Thumb } from '@/components/admin/Badges';
import { useAuth } from '@/components/admin/AuthContext';
import ConfirmModal from '@/components/ui/ConfirmModal';

type C = { id: string; title: string; slug: string; thumbnail: string | null; status: string; isFeatured: boolean; fees: number | null; discountedFees: number | null; duration: string | null; category: { name: string } | null };

export default function CoursesAdminPage() {
  const { can } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' } | null>(null);
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [deleting, setDeleting] = useState<string[] | null>(null);
  const [hiding, setHiding] = useState<{ id: string; status: string } | null>(null);
  const [reorder, setReorder] = useState(false);
  useEffect(() => setPage(1), [dq, status, categoryId, limit]);

  const cats = useQuery({ queryKey: ['/admin/course-categories', 'options'], queryFn: () => api.get<any[]>('/admin/course-categories?limit=100').then((r) => r.data) });
  const list = useAdminList<C>('/admin/courses', { page, limit, q: dq || undefined, sort: sort?.key, order: sort?.order, status: status || undefined, categoryId: categoryId || undefined });
  const patch = useAdminMutation('/admin/courses', ({ id, body }: { id: string; body: Record<string, unknown> }) => api.patch(`/admin/courses/${id}/status`, body), { onSuccess: () => setHiding(null) });
  const del = useAdminMutation('/admin/courses', (ids: string[]) => (ids.length === 1 ? api.delete(`/admin/courses/${ids[0]}`) : api.post('/admin/courses/bulk-delete', { ids })), { onSuccess: () => setDeleting(null) });

  return (
    <RequireRole roles={['ADMIN', 'EDITOR']}>
      <PageHeader
        title="Courses"
        subtitle="Only Published courses appear on the website."
        actions={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setReorder(true)}><BsArrowDownUp /> Reorder</button>
            <Link href="/admin/courses/new" className="btn btn-primary"><BsPlusLg /> Add course</Link>
          </>
        }
      />
      <DataTable<C>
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
        searchPlaceholder="Search courses…"
        sort={sort}
        onSort={setSort}
        selectable={can(['ADMIN'])}
        onBulkDelete={setDeleting}
        emptyTitle="No courses found"
        toolbar={
          <>
            <Form.Select size="sm" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
              <option value="">Status: all</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="INACTIVE">Inactive</option>
            </Form.Select>
            <Form.Select size="sm" style={{ width: 'auto' }} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Category filter">
              <option value="">Category: all</option>
              {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Form.Select>
          </>
        }
        columns={[
          { key: 'thumbnail', label: '', render: (r) => <Thumb src={r.thumbnail} /> },
          { key: 'title', label: 'Course', sortable: true, render: (r) => <><Link href={`/admin/courses/${r.id}`} className="fw-semibold text-reset">{r.title}</Link><div className="small text-muted">{r.category?.name ?? 'Uncategorised'} · {r.duration}</div></> },
          { key: 'fees', label: 'Fees', sortable: true, render: (r) => <>{formatINR(r.discountedFees ?? r.fees)}{r.discountedFees != null && r.fees != null && <div className="small text-muted text-decoration-line-through">{formatINR(r.fees)}</div>}</> },
          {
            key: 'isFeatured',
            label: 'Featured',
            render: (r) => (
              <button type="button" className="btn btn-sm btn-link text-warning p-0" onClick={() => patch.mutate({ id: r.id, body: { isFeatured: !r.isFeatured } })} aria-label={r.isFeatured ? 'Unfeature' : 'Feature'} title={r.isFeatured ? 'Featured: click to remove' : 'Mark as featured'}>
                {r.isFeatured ? <BsStarFill size={18} /> : <BsStar size={18} />}
              </button>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            sortable: true,
            render: (r) => (
              <Form.Select size="sm" value={r.status} style={{ width: 130 }} aria-label="Change status" onChange={(e) => (r.status === 'PUBLISHED' && e.target.value !== 'PUBLISHED' ? setHiding({ id: r.id, status: e.target.value }) : patch.mutate({ id: r.id, body: { status: e.target.value } }))}>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="INACTIVE">Inactive</option>
              </Form.Select>
            ),
          },
        ]}
        actions={(r) => (
          <>
            {r.status === 'PUBLISHED' && <a href={`/courses/${r.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-light" aria-label="View on website" title="View on website"><BsBoxArrowUpRight /></a>}
            <Link href={`/admin/courses/${r.id}`} className="btn btn-sm btn-light" aria-label="Edit" title="Edit"><BsPencilSquare /></Link>
            {can(['ADMIN']) && <button type="button" className="btn btn-sm btn-light text-danger" onClick={() => setDeleting([r.id])} aria-label="Delete" title="Delete"><BsTrash /></button>}
          </>
        )}
      />
      <ConfirmModal show={!!deleting} title="Delete course?" message="The course page, syllabus and FAQs will be deleted. Existing certificates keep the course name." loading={del.isPending} onCancel={() => setDeleting(null)} onConfirm={() => deleting && del.mutate(deleting)} />
      <ConfirmModal show={!!hiding} title="Unpublish this course?" message="It will disappear from the website and the enquiry form." confirmText="Unpublish" variant="warning" loading={patch.isPending} onCancel={() => setHiding(null)} onConfirm={() => hiding && patch.mutate({ id: hiding.id, body: { status: hiding.status } })} />
      <ReorderModal<C> show={reorder} onHide={() => setReorder(false)} endpoint="/admin/courses" label={(r) => <span className="d-flex align-items-center gap-2"><Thumb src={r.thumbnail} /> <span className="fw-semibold">{r.title}</span></span>} onSaved={() => list.refetch()} />
    </RequireRole>
  );
}
