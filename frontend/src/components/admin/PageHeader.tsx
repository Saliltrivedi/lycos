'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SEGMENT_LABEL } from './nav';

export default function PageHeader({ title, subtitle, actions, crumbs }: { title: string; subtitle?: string; actions?: React.ReactNode; crumbs?: { label: string; href?: string }[] }) {
  const pathname = usePathname();
  const auto = pathname
    .split('/')
    .filter(Boolean)
    .map((seg, i, arr) => ({ label: SEGMENT_LABEL[seg] ?? (seg.length > 20 ? 'Edit' : seg), href: '/' + arr.slice(0, i + 1).join('/') }));
  const items = crumbs ?? auto;
  return (
    <div className="admin-page-header">
      <div>
        {items.length > 1 && (
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb">
              {items.map((c, i) =>
                i < items.length - 1 && c.href ? (
                  <li key={i} className="breadcrumb-item">
                    <Link href={c.href}>{c.label}</Link>
                  </li>
                ) : (
                  <li key={i} className="breadcrumb-item active" aria-current="page">
                    {c.label}
                  </li>
                ),
              )}
            </ol>
          </nav>
        )}
        <h1>{title}</h1>
        {subtitle && <p className="text-muted mb-0 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
