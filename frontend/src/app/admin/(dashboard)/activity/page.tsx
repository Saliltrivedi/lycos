'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Form, OverlayTrigger, Popover } from 'react-bootstrap';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import DataTable from '@/components/admin/DataTable';
import { api, toQuery } from '@/lib/admin-api';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDateTime } from '@/lib/utils';
import type { ApiResponse } from '@/types';

type Log = { id: string; action: string; entity: string; entityId: string | null; details: Record<string, unknown> | null; ip: string | null; createdAt: string; adminUser: { id: string; name: string; email: string } | null };
const ACTION_CLASS: Record<string, string> = { CREATE: 'success', UPDATE: 'primary', DELETE: 'danger', LOGIN: 'info', LOGOUT: 'secondary', STATUS: 'warning', IMPORT: 'info', EXPORT: 'secondary' };
const ACTIONS = ['CREATE', 'UPDATE', 'DELETE', 'STATUS', 'REORDER', 'IMPORT', 'EXPORT', 'LOGIN', 'LOGOUT', 'PASSWORD'];

export default function ActivityPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [entity, setEntity] = useState('');
  const [action, setAction] = useState('');
  useEffect(() => setPage(1), [dq, entity, action, limit]);
  const list = useQuery({
    queryKey: ['/admin/activity-logs', { page, limit, dq, entity, action }],
    queryFn: () => api.get<Log[]>(`/admin/activity-logs${toQuery({ page, limit, q: dq || undefined, entity: entity || undefined, action: action || undefined })}`) as Promise<ApiResponse<Log[]> & { entities?: string[] }>,
    placeholderData: (p) => p,
  });
  return (
    <RequireRole roles={['ADMIN']}>
      <PageHeader title="Activity log" subtitle="Who changed what, and when." />
      <DataTable<Log>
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
        searchPlaceholder="Search user or module…"
        emptyTitle="No activity recorded"
        toolbar={
          <>
            <Form.Select size="sm" style={{ width: 'auto' }} value={entity} onChange={(e) => setEntity(e.target.value)} aria-label="Module filter">
              <option value="">Module: all</option>
              {list.data?.entities?.map((e) => <option key={e} value={e}>{e}</option>)}
            </Form.Select>
            <Form.Select size="sm" style={{ width: 'auto' }} value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action filter">
              <option value="">Action: all</option>
              {ACTIONS.map((a) => <option key={a} value={a}>{a.toLowerCase()}</option>)}
            </Form.Select>
          </>
        }
        columns={[
          { key: 'createdAt', label: 'When', render: (r) => <span className="small text-nowrap">{formatDateTime(r.createdAt)}</span> },
          { key: 'adminUser', label: 'User', render: (r) => r.adminUser ? <><div className="fw-semibold small">{r.adminUser.name}</div><div className="small text-muted">{r.adminUser.email}</div></> : <span className="text-muted small">System</span> },
          { key: 'action', label: 'Action', render: (r) => <span className={`badge badge-soft-${ACTION_CLASS[r.action] ?? 'secondary'}`}>{r.action.toLowerCase()}</span> },
          { key: 'entity', label: 'Module', render: (r) => <span className="small">{r.entity}</span> },
          {
            key: 'details',
            label: 'Details',
            render: (r) => {
              const d = r.details ?? {};
              const label = (d.title ?? d.name ?? d.label ?? d.count ?? '') as string | number;
              return Object.keys(d).length ? (
                <OverlayTrigger trigger={['hover', 'focus']} placement="left" overlay={<Popover><Popover.Body><pre className="small mb-0" style={{ whiteSpace: 'pre-wrap', maxWidth: 280 }}>{JSON.stringify(d, null, 2)}</pre></Popover.Body></Popover>}>
                  <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none text-truncate d-inline-block" style={{ maxWidth: 240 }}>{String(label || 'View')}</button>
                </OverlayTrigger>
              ) : <span className="text-muted small">—</span>;
            },
          },
          { key: 'ip', label: 'IP', render: (r) => <span className="small text-muted font-monospace">{r.ip ?? '—'}</span> },
        ]}
      />
    </RequireRole>
  );
}
