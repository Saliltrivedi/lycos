import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/config';
import { fetchData } from '@/lib/public-api';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await fetchData<{ courses: { slug: string; updatedAt: string }[]; announcements: { slug: string; updatedAt: string }[] }>('/sitemap-data', ['courses', 'announcements']);
  const now = new Date();
  const staticPages = ['', '/about', '/courses', '/gallery', '/verify-certificate', '/contact', '/announcements'].map((p) => ({
    url: `${SITE_URL}${p}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: p === '' ? 1 : 0.8,
  }));
  return [
    ...staticPages,
    ...(data?.courses ?? []).map((c) => ({ url: `${SITE_URL}/courses/${c.slug}`, lastModified: new Date(c.updatedAt), changeFrequency: 'monthly' as const, priority: 0.9 })),
    ...(data?.announcements ?? []).map((a) => ({ url: `${SITE_URL}/announcements/${a.slug}`, lastModified: new Date(a.updatedAt), changeFrequency: 'monthly' as const, priority: 0.6 })),
  ];
}
