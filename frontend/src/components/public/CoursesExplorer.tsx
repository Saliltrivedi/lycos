'use client';

import { useEffect, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BsSearch, BsXCircle } from 'react-icons/bs';

/** Category pills, debounced search and sort; state lives in the URL so filtered views are shareable. */
export default function CoursesExplorer({ categories, total }: { categories: { name: string; slug: string; courseCount?: number }[]; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get('q') ?? '');
  const category = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'popular';

  const update = (patch: Record<string, string>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) (v ? sp.set(k, v) : sp.delete(k));
    if (!('page' in patch)) sp.delete('page');
    if (sp.get('sort') === 'popular') sp.delete('sort');
    startTransition(() => router.push(`${pathname}${sp.toString() ? `?${sp}` : ''}`, { scroll: false }));
  };

  useEffect(() => {
    const current = params.get('q') ?? '';
    if (q === current) return;
    const t = setTimeout(() => update({ q }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="mb-4" aria-busy={pending}>
      <div className="row g-3 align-items-center mb-3">
        <div className="col-lg-6">
          <div className="search-input">
            <BsSearch aria-hidden="true" />
            <label htmlFor="course-search" className="visually-hidden">
              Search courses
            </label>
            <input id="course-search" type="search" className="form-control form-control-lg" placeholder="Search courses, e.g. Python, Tally…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="col-sm-6 col-lg-3 ms-lg-auto">
          <label htmlFor="course-sort" className="visually-hidden">
            Sort courses
          </label>
          <select id="course-sort" className="form-select form-select-lg rounded-pill" value={sort} onChange={(e) => update({ sort: e.target.value })}>
            <option value="popular">Most popular</option>
            <option value="newest">Newest first</option>
            <option value="fees_asc">Fees: low to high</option>
            <option value="fees_desc">Fees: high to low</option>
            <option value="duration">Shortest duration</option>
          </select>
        </div>
      </div>
      <div className="d-flex flex-wrap align-items-center gap-3 justify-content-between">
        <div className="filter-pills" role="tablist" aria-label="Course categories">
          {[{ name: 'All courses', slug: '' }, ...categories].map((c) => (
            <button key={c.slug || 'all'} type="button" role="tab" aria-selected={category === c.slug} className={`pill ${category === c.slug ? 'active' : ''}`} onClick={() => update({ category: c.slug })}>
              {c.name}
              {'courseCount' in c && c.courseCount !== undefined && <span className="count">{c.courseCount}</span>}
            </button>
          ))}
        </div>
        <div className="small text-muted d-flex align-items-center gap-2">
          {pending ? 'Updating…' : `${total} course${total === 1 ? '' : 's'} found`}
          {(category || params.get('q') || params.get('sort')) && (
            <button type="button" className="btn btn-link btn-sm p-0 d-inline-flex align-items-center gap-1" onClick={() => { setQ(''); startTransition(() => router.push(pathname, { scroll: false })); }}>
              <BsXCircle /> Clear filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
