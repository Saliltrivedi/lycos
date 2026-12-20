import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BsArrowLeft, BsCalendar3 } from 'react-icons/bs';
import { fetchData } from '@/lib/public-api';
import { buildMetadata } from '@/lib/seo';
import { SITE_URL } from '@/lib/config';
import type { Announcement } from '@/types';
import { formatDate } from '@/lib/utils';
import PageHero from '@/components/public/PageHero';
import RichText from '@/components/public/RichText';
import ShareButtons from '@/components/public/ShareButtons';
import Img from '@/components/ui/Img';

export const revalidate = 300;

export async function generateStaticParams() {
  const data = await fetchData<{ announcements: { slug: string }[] }>('/sitemap-data', ['announcements']);
  return (data?.announcements ?? []).map((a) => ({ slug: a.slug }));
}

const get = (slug: string) => fetchData<Announcement>(`/announcements/${encodeURIComponent(slug)}`, ['announcements']);

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const a = await get(params.slug);
  if (!a) return { title: 'Announcement not found' };
  return buildMetadata('announcements', `/announcements/${a.slug}`, { title: a.title, description: a.excerpt ?? undefined, image: a.image });
}

export default async function AnnouncementPage({ params }: { params: { slug: string } }) {
  const a = await get(params.slug);
  if (!a) notFound();
  return (
    <>
      <PageHero title={a.title} crumbs={[{ label: 'Announcements', href: '/announcements' }, { label: a.title.length > 40 ? `${a.title.slice(0, 40)}…` : a.title }]}>
        <p className="mt-3 mb-0 d-flex align-items-center gap-2 text-white-75">
          <BsCalendar3 /> {formatDate(a.publishDate, { day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </PageHero>
      <section className="section section-soft pt-4">
        <div className="container">
          <div className="row justify-content-center">
            <article className="col-lg-8">
              <div className="detail-block">
                {a.image && (
                  <div className="position-relative rounded-4 overflow-hidden mb-4" style={{ aspectRatio: '16/9' }}>
                    <Img src={a.image} alt="" fill sizes="(max-width: 992px) 100vw, 800px" priority />
                  </div>
                )}
                {a.excerpt && <p className="lead fw-semibold">{a.excerpt}</p>}
                <RichText html={a.content} />
                <hr className="my-4" />
                <div className="d-flex flex-wrap justify-content-between gap-3 align-items-center">
                  <Link href="/announcements" className="link-arrow">
                    <BsArrowLeft /> All announcements
                  </Link>
                  <ShareButtons url={`${SITE_URL}/announcements/${a.slug}`} title={a.title} />
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
