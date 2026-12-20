'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodTypeAny } from 'zod';
import { Modal, Spinner, Form } from 'react-bootstrap';
import { useQueryClient } from '@tanstack/react-query';
import { BsArrowDownUp, BsPencilSquare, BsPlusLg, BsTrash } from 'react-icons/bs';
import toast from 'react-hot-toast';
import type { Role } from '@/types';
import { api, ApiError } from '@/lib/admin-api';
import { useAdminList, useAdminMutation } from '@/hooks/useAdminList';
import { useDebounce } from '@/hooks/useDebounce';
import { confirmDiscard, useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import ConfirmModal from '@/components/ui/ConfirmModal';
import DataTable, { type Column } from './DataTable';
import FormField, { type FieldDef } from './fields/FormField';
import ReorderModal from './ReorderModal';
import PageHeader from './PageHeader';
import { useAuth } from './AuthContext';

export interface ResourceConfig<T extends { id: string }> {
  endpoint: string;
  title: string;
  singular: string;
  subtitle?: string;
  columns: Column<T>[];
  fields: FieldDef[];
  schema: ZodTypeAny;
  defaults: Record<string, any>;
  toForm?: (row: T) => Record<string, any>;
  toPayload?: (values: Record<string, any>) => Record<string, any>;
  filters?: { key: string; label: string; options: { value: string; label: string }[] }[];
  searchPlaceholder?: string;
  sortable?: boolean;
  reorderable?: boolean;
  reorderLabel?: (row: T) => React.ReactNode;
  /** Boolean field toggled inline (PATCH /:id/status). */
  statusField?: string;
  statusLabel?: string;
  writeRoles?: Role[];
  deleteRoles?: Role[];
  formSize?: 'lg' | 'xl';
  extraActions?: (row: T) => React.ReactNode;
  headerActions?: React.ReactNode;
  emptyMessage?: string;
}

function ResourceForm<T extends { id: string }>({ cfg, row, onClose }: { cfg: ResourceConfig<T>; row: T | null; onClose: () => void }) {
  const initial = useMemo(() => (row ? { ...cfg.defaults, ...(cfg.toForm ? cfg.toForm(row) : row) } : cfg.defaults), [row, cfg]);
  const { register, control, handleSubmit, setValue, setError, watch, formState: { errors, isDirty, isSubmitting } } = useForm({ resolver: zodResolver(cfg.schema as any), defaultValues: initial });
  const values = watch();
  useUnsavedChanges(isDirty);
  const qc = useQueryClient();

  const submit = handleSubmit(async (vals) => {
    const payload = cfg.toPayload ? cfg.toPayload(vals) : vals;
    try {
      const res = row ? await api.put(`${cfg.endpoint}/${row.id}`, payload) : await api.post(cfg.endpoint, payload);
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: [cfg.endpoint] });
      onClose();
    } catch (e) {
      const err = e as ApiError;
      err.fieldErrors?.forEach((fe) => setError(fe.field as any, { message: fe.message }));
      toast.error(err.message);
    }
  });

  const close = () => (!isDirty || confirmDiscard()) && onClose();

  return (
    <Modal show onHide={close} size={cfg.formSize ?? 'lg'} centered scrollable backdrop="static">
      <Form onSubmit={submit} noValidate className="d-flex flex-column" style={{ maxHeight: 'calc(100vh - 3.5rem)' }}>
        <Modal.Header closeButton>
          <Modal.Title className="h5 fw-800">{row ? `Edit ${cfg.singular.toLowerCase()}` : `Add ${cfg.singular.toLowerCase()}`}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="row g-3">
            {cfg.fields.map((f) => (
              <FormField key={f.name} field={f} control={control} register={register} errors={errors} setValue={setValue} values={values} />
            ))}
          </div>
        </Modal.Body>
        <Modal.Footer>
          {isDirty && <span className="small text-warning me-auto">Unsaved changes</span>}
          <button type="button" className="btn btn-light" onClick={close}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting && <Spinner size="sm" />} {row ? 'Save changes' : `Create ${cfg.singular.toLowerCase()}`}
          </button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default function ResourceManager<T extends { id: string }>({ cfg, embedded }: { cfg: ResourceConfig<T>; embedded?: boolean }) {
  const { can } = useAuth();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [sort, setSort] = useState<{ key: string; order: 'asc' | 'desc' } | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<T | null | undefined>(undefined); // undefined = closed, null = new
  const [deleting, setDeleting] = useState<string[] | null>(null);
  const [statusChange, setStatusChange] = useState<{ row: T; value: boolean } | null>(null);
  const [reorder, setReorder] = useState(false);

  useEffect(() => setPage(1), [dq, filters, limit]);

  const params = { page, limit, q: dq || undefined, sort: sort?.key, order: sort?.order, ...filters };
  const list = useAdminList<T>(cfg.endpoint, params);
  const canWrite = can(cfg.writeRoles);
  const canDelete = can(cfg.deleteRoles);

  const del = useAdminMutation(cfg.endpoint, (ids: string[]) => (ids.length === 1 ? api.delete(`${cfg.endpoint}/${ids[0]}`) : api.post(`${cfg.endpoint}/bulk-delete`, { ids })), { onSuccess: () => setDeleting(null) });
  const status = useAdminMutation(cfg.endpoint, ({ id, value }: { id: string; value: boolean }) => api.patch(`${cfg.endpoint}/${id}/status`, { [cfg.statusField!]: value }), { onSuccess: () => setStatusChange(null) });

  const columns: Column<T>[] = [
    ...cfg.columns,
    ...(cfg.statusField
      ? [
          {
            key: cfg.statusField,
            label: cfg.statusLabel ?? 'Active',
            render: (row: T) => (
              <Form.Check
                type="switch"
                checked={Boolean((row as any)[cfg.statusField!])}
                disabled={!canWrite || status.isPending}
                onChange={(e) => (e.target.checked ? status.mutate({ id: row.id, value: true }) : setStatusChange({ row, value: false }))}
                aria-label="Toggle visibility"
              />
            ),
          },
        ]
      : []),
  ];

  const header = (
    <PageHeader
      title={cfg.title}
      subtitle={cfg.subtitle}
      actions={
        <>
          {cfg.headerActions}
          {cfg.reorderable && canWrite && (
            <button type="button" className="btn btn-outline-secondary" onClick={() => setReorder(true)}>
              <BsArrowDownUp /> Reorder
            </button>
          )}
          {canWrite && (
            <button type="button" className="btn btn-primary" onClick={() => setEditing(null)}>
              <BsPlusLg /> Add {cfg.singular.toLowerCase()}
            </button>
          )}
        </>
      }
    />
  );

  return (
    <>
      {embedded ? (
        <div className="d-flex justify-content-end gap-2 mb-3">
          {cfg.reorderable && canWrite && <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setReorder(true)}><BsArrowDownUp /> Reorder</button>}
          {canWrite && <button type="button" className="btn btn-sm btn-primary" onClick={() => setEditing(null)}><BsPlusLg /> Add {cfg.singular.toLowerCase()}</button>}
        </div>
      ) : (
        header
      )}
      <DataTable<T>
        columns={columns}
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
        searchPlaceholder={cfg.searchPlaceholder}
        sort={sort}
        onSort={cfg.sortable === false ? undefined : setSort}
        selectable={canDelete}
        onBulkDelete={(ids) => setDeleting(ids)}
        emptyTitle={`No ${cfg.title.toLowerCase()} yet`}
        emptyMessage={cfg.emptyMessage ?? (canWrite ? `Click “Add ${cfg.singular.toLowerCase()}” to create the first one.` : undefined)}
        toolbar={cfg.filters?.map((f) => (
          <Form.Select key={f.key} size="sm" style={{ width: 'auto' }} value={filters[f.key] ?? ''} onChange={(e) => setFilters((s) => ({ ...s, [f.key]: e.target.value }))} aria-label={f.label}>
            <option value="">{f.label}: all</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </Form.Select>
        ))}
        actions={(row) => (
          <>
            {cfg.extraActions?.(row)}
            {canWrite && (
              <button type="button" className="btn btn-sm btn-light" onClick={() => setEditing(row)} aria-label="Edit" title="Edit">
                <BsPencilSquare />
              </button>
            )}
            {canDelete && (
              <button type="button" className="btn btn-sm btn-light text-danger" onClick={() => setDeleting([row.id])} aria-label="Delete" title="Delete">
                <BsTrash />
              </button>
            )}
          </>
        )}
      />

      {editing !== undefined && <ResourceForm cfg={cfg} row={editing} onClose={() => setEditing(undefined)} />}

      <ConfirmModal
        show={!!deleting}
        title={deleting && deleting.length > 1 ? `Delete ${deleting.length} items?` : `Delete this ${cfg.singular.toLowerCase()}?`}
        message="This cannot be undone. It will be removed from the website immediately."
        loading={del.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && del.mutate(deleting)}
      />
      <ConfirmModal
        show={!!statusChange}
        title="Hide from the website?"
        message="This item will no longer be visible to visitors. You can turn it back on at any time."
        confirmText="Hide"
        variant="warning"
        loading={status.isPending}
        onCancel={() => setStatusChange(null)}
        onConfirm={() => statusChange && status.mutate({ id: statusChange.row.id, value: false })}
      />
      {cfg.reorderable && (
        <ReorderModal<T>
          show={reorder}
          onHide={() => setReorder(false)}
          endpoint={cfg.endpoint}
          label={cfg.reorderLabel ?? ((r: any) => <span className="fw-semibold">{r.title ?? r.name ?? r.heading ?? r.label ?? r.studentName}</span>)}
          onSaved={() => {
            toast.success('Order saved');
            qc.invalidateQueries({ queryKey: [cfg.endpoint] });
          }}
        />
      )}
    </>
  );
}
