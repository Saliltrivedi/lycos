'use client';

import { useState } from 'react';
import { Form, Spinner } from 'react-bootstrap';
import { BsArrowClockwise, BsChevronDown, BsChevronExpand, BsChevronUp, BsSearch, BsTrash } from 'react-icons/bs';
import type { PageMeta } from '@/types';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => React.ReactNode;
  sortable?: boolean;
  className?: string;
  width?: number | string;
}

export default function DataTable<T extends { id: string }>({
  columns,
  rows,
  loading,
  error,
  onRetry,
  meta,
  page,
  onPage,
  limit,
  onLimit,
  search,
  onSearch,
  searchPlaceholder = 'Search…',
  sort,
  onSort,
  selectable,
  onBulkDelete,
  actions,
  toolbar,
  emptyTitle = 'Nothing here yet',
  emptyMessage,
}: {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  meta?: PageMeta;
  page?: number;
  onPage?: (p: number) => void;
  limit?: number;
  onLimit?: (n: number) => void;
  search?: string;
  onSearch?: (q: string) => void;
  searchPlaceholder?: string;
  sort?: { key: string; order: 'asc' | 'desc' } | null;
  onSort?: (s: { key: string; order: 'asc' | 'desc' } | null) => void;
  selectable?: boolean;
  onBulkDelete?: (ids: string[]) => void;
  actions?: (row: T) => React.ReactNode;
  toolbar?: React.ReactNode;
  emptyTitle?: string;
  emptyMessage?: string;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r.id));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const sortIcon = (key: string) => (sort?.key !== key ? <BsChevronExpand className="opacity-50" /> : sort.order === 'asc' ? <BsChevronUp /> : <BsChevronDown />);
  const cycleSort = (key: string) => {
    if (!onSort) return;
    if (sort?.key !== key) onSort({ key, order: 'asc' });
    else if (sort.order === 'asc') onSort({ key, order: 'desc' });
    else onSort(null);
  };

  const colCount = columns.length + (selectable ? 1 : 0) + (actions ? 1 : 0);

  return (
    <div className="admin-card data-table">
      {(onSearch || toolbar || (selectable && selected.length > 0)) && (
        <div className="table-toolbar">
          {onSearch && (
            <div className="position-relative" style={{ minWidth: 220, flex: '1 1 260px', maxWidth: 360 }}>
              <BsSearch className="position-absolute text-muted" style={{ left: 12, top: '50%', transform: 'translateY(-50%)' }} aria-hidden="true" />
              <Form.Control type="search" placeholder={searchPlaceholder} value={search} onChange={(e) => onSearch(e.target.value)} style={{ paddingLeft: 36 }} aria-label="Search" size="sm" />
            </div>
          )}
          {toolbar}
          {selectable && selected.length > 0 && onBulkDelete && (
            <button type="button" className="btn btn-sm btn-outline-danger ms-auto" onClick={() => { onBulkDelete(selected); setSelected([]); }}>
              <BsTrash /> Delete {selected.length} selected
            </button>
          )}
        </div>
      )}
      <div className="table-responsive">
        <table className="table table-hover">
          <thead>
            <tr>
              {selectable && (
                <th style={{ width: 40 }}>
                  <Form.Check checked={allSelected} onChange={toggleAll} aria-label="Select all rows" />
                </th>
              )}
              {columns.map((c) => (
                <th key={c.key} className={c.className} style={{ width: c.width }} aria-sort={sort?.key === c.key ? (sort.order === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {c.sortable && onSort ? (
                    <button type="button" className="sort-btn" onClick={() => cycleSort(c.key)}>
                      {c.label} {sortIcon(c.key)}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
              {actions && <th className="text-end">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: colCount }).map((__, j) => (
                    <td key={j}>
                      <Skeleton height={14} width={j === 0 ? '60%' : '80%'} />
                    </td>
                  ))}
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={colCount}>
                  <div className="text-center py-5">
                    <p className="text-danger fw-semibold mb-3">{error}</p>
                    {onRetry && (
                      <button type="button" className="btn btn-sm btn-outline-primary" onClick={onRetry}>
                        <BsArrowClockwise /> Retry
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={colCount}>
                  <EmptyState title={emptyTitle} message={emptyMessage} />
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className={selected.includes(row.id) ? 'table-active' : undefined}>
                  {selectable && (
                    <td>
                      <Form.Check checked={selected.includes(row.id)} onChange={() => toggle(row.id)} aria-label="Select row" />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key} className={c.className}>
                      {c.render ? c.render(row) : String((row as any)[c.key] ?? '')}
                    </td>
                  ))}
                  {actions && (
                    <td className="text-end text-nowrap">
                      <div className="d-inline-flex gap-1">{actions(row)}</div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {meta && onPage && (
        <div className="table-footer">
          <div className="small text-muted d-flex align-items-center gap-2">
            {loading && <Spinner size="sm" />}
            {meta.total === 0 ? 'No results' : `Showing ${(meta.page - 1) * meta.limit + 1}–${Math.min(meta.page * meta.limit, meta.total)} of ${meta.total}`}
            {onLimit && (
              <Form.Select size="sm" value={limit} onChange={(e) => onLimit(Number(e.target.value))} style={{ width: 'auto' }} aria-label="Rows per page">
                {[10, 20, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n} / page
                  </option>
                ))}
              </Form.Select>
            )}
          </div>
          {meta.totalPages > 1 && (
            <nav aria-label="Table pages">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item ${page! <= 1 ? 'disabled' : ''}`}>
                  <button type="button" className="page-link" onClick={() => onPage(page! - 1)} aria-label="Previous">‹</button>
                </li>
                {Array.from({ length: meta.totalPages })
                  .map((_, i) => i + 1)
                  .filter((p) => p === 1 || p === meta.totalPages || Math.abs(p - page!) <= 1)
                  .map((p, i, arr) => (
                    <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
                      {i > 0 && p - arr[i - 1]! > 1 && <span className="page-link border-0 bg-transparent">…</span>}
                      <button type="button" className="page-link" onClick={() => onPage(p)} aria-current={p === page ? 'page' : undefined}>
                        {p}
                      </button>
                    </li>
                  ))}
                <li className={`page-item ${page! >= meta.totalPages ? 'disabled' : ''}`}>
                  <button type="button" className="page-link" onClick={() => onPage(page! + 1)} aria-label="Next">›</button>
                </li>
              </ul>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
