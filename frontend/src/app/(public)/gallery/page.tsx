import type { Metadata } from 'next';
import { fetchApi, fetchData } from '@/lib/public-api';
import { buildMetadata } from '@/lib/seo';
import type { GalleryCategory, GalleryItem } from '@/types';
import PageHero from '@/components/public/PageHero';
import GalleryGrid from '@/components/public/GalleryGrid';

export const revalidate = 300;

export function generateMetadata(): Promise<Metadata> {
  return buildMetadata('gallery', '/gallery');
}

export default async function GalleryPage() {
  const [res, categories] = await Promise.all([fetchApi<GalleryItem[]>('/gallery?limit=12', ['gallery']), fetchData<GalleryCategory[]>('/gallery-categories', ['gallery'])]);
  return (
    <>
      <PageHero title="Gallery" subtitle="Moments from our classrooms, computer labs, events and certificate ceremonies." crumbs={[{ label: 'Gallery' }]} eyebrow="LIFE AT LYCOS" />
      <section className="section section-soft pt-4">
        <div className="container">
          <GalleryGrid initialItems={res?.data ?? []} initialMeta={res?.meta} categories={categories ?? []} />
        </div>
      </section>
    </>
  );
}
