import type { Metadata } from 'next';
import Link from 'next/link';
import { BsMegaphone } from 'react-icons/bs';
import { fetchApi } from '@/lib/public-api';
import { buildMetadata } from '@/lib/seo';
import type { Announcement } from '@/types';
import PageHero from '@/components/public/PageHero';
import AnnouncementCard from '@/components/public/AnnouncementCard';
import EmptyState from '@/components/ui/EmptyState';

export const revalidate = 300;

export function generateMetadata(): Promise<Metadata> {
  return buildMetadata('announcements', '/announcements');
}

export default async function AnnouncementsPage({ searchParams }: { searchParams: { page?: string } }) {
  const page = Math.max(1, Number(searchParams.page) || 1);
  const res = await fetchApi<Announcement[]>(`/announcements?page=${page}&limit=9`, ['announcements']);
  const items = res?.data ?? [];
  const meta = res?.meta;
  return (
    <>
      <PageHero
        title="Announcements"
        subtitle="Admissions, new batches, exam dates and news from the institute."
        crumbs={[{ label: 'Announcements' }]}
        eyebrow="LATEST UPDATES"
      />
      <section className="section section-soft pt-4">
        <div className="container">
          {items.length === 0 ? (
            <EmptyState
              icon={<BsMegaphone size={40} />}
              title="No announcements right now"
              message="New updates will appear here."
            />
          ) : (
            <>
              <h2 className="visually-hidden">Latest announcements</h2>
              <div className="row g-4">
                {items.map((a) => (
                  <div key={a.id} className="col-md-6 col-lg-4">
                    <AnnouncementCard item={a} />
                  </div>
                ))}
              </div>
            </>
          )}
          {meta && meta.totalPages > 1 && (
            <nav className="mt-5 d-flex justify-content-center" aria-label="Announcement pages">
              <ul className="pagination">
                {Array.from({ length: meta.totalPages }).map((_, i) => (
                  <li key={i} className={`page-item ${page === i + 1 ? 'active' : ''}`}>
                    <Link
                      className="page-link"
                      href={i === 0 ? '/announcements' : `/announcements?page=${i + 1}`}
                    >
                      {i + 1}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </section>
    </>
  );
}
