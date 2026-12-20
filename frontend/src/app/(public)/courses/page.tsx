import type { Metadata } from 'next';
import Link from 'next/link';
import { BsJournalX } from 'react-icons/bs';
import { fetchApi, fetchData } from '@/lib/public-api';
import { buildMetadata } from '@/lib/seo';
import type { CourseCard as CourseCardT, CourseCategory } from '@/types';
import PageHero from '@/components/public/PageHero';
import CourseCard from '@/components/public/CourseCard';
import CoursesExplorer from '@/components/public/CoursesExplorer';
import EmptyState from '@/components/ui/EmptyState';

export const revalidate = 300;

export function generateMetadata(): Promise<Metadata> {
  return buildMetadata('courses', '/courses');
}

type SP = { category?: string; q?: string; sort?: string; page?: string };

export default async function CoursesPage({ searchParams }: { searchParams: SP }) {
  const page = Math.max(1, Number(searchParams.page) || 1);
  const qs = new URLSearchParams({ page: String(page), limit: '9' });
  if (searchParams.category) qs.set('category', searchParams.category);
  if (searchParams.q) qs.set('q', searchParams.q.slice(0, 100));
  if (searchParams.sort) qs.set('sort', searchParams.sort);

  const [res, categories] = await Promise.all([
    fetchApi<CourseCardT[]>(`/courses?${qs}`, ['courses']),
    fetchData<CourseCategory[]>('/course-categories', ['courses']),
  ]);
  const courses = res?.data ?? [];
  const meta = res?.meta;

  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) if (v && k !== 'page') sp.set(k, v);
    if (p > 1) sp.set('page', String(p));
    return `/courses${sp.toString() ? `?${sp}` : ''}`;
  };

  return (
    <>
      <PageHero
        title="Our Courses"
        subtitle="Career-focused computer courses with practical training, flexible batches and verifiable certificates."
        crumbs={[{ label: 'Courses' }]}
        eyebrow="EXPLORE PROGRAMS"
      />
      <section className="section section-soft pt-4">
        <div className="container">
          <CoursesExplorer
            categories={(categories ?? []).map((c) => ({
              name: c.name,
              slug: c.slug,
              courseCount: c.courseCount,
            }))}
            total={meta?.total ?? courses.length}
          />
          {courses.length === 0 ? (
            <EmptyState
              icon={<BsJournalX size={40} />}
              title="No courses found"
              message="Try a different search or category, or contact us and we’ll help you find the right course."
              action={
                <Link href="/courses" className="btn btn-outline-primary">
                  Show all courses
                </Link>
              }
            />
          ) : (
            <>
              <h2 className="visually-hidden">Course list</h2>
              <div className="row g-4">
                {courses.map((c, i) => (
                  <div key={c.id} className="col-md-6 col-lg-4">
                    <CourseCard course={c} priority={i < 3} />
                  </div>
                ))}
              </div>
            </>
          )}
          {meta && meta.totalPages > 1 && (
            <nav className="mt-5 d-flex justify-content-center" aria-label="Course pages">
              <ul className="pagination">
                <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
                  <Link
                    className="page-link"
                    href={pageHref(page - 1)}
                    aria-label="Previous page"
                    scroll={false}
                  >
                    ‹
                  </Link>
                </li>
                {Array.from({ length: meta.totalPages }).map((_, i) => (
                  <li key={i} className={`page-item ${page === i + 1 ? 'active' : ''}`}>
                    <Link
                      className="page-link"
                      href={pageHref(i + 1)}
                      aria-current={page === i + 1 ? 'page' : undefined}
                      scroll={false}
                    >
                      {i + 1}
                    </Link>
                  </li>
                ))}
                <li className={`page-item ${page >= meta.totalPages ? 'disabled' : ''}`}>
                  <Link className="page-link" href={pageHref(page + 1)} aria-label="Next page" scroll={false}>
                    ›
                  </Link>
                </li>
              </ul>
            </nav>
          )}
        </div>
      </section>
    </>
  );
}
