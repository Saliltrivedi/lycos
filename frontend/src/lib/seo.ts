import type { Metadata } from 'next';
import { SITE_URL } from './config';
import { getSeo, getSite } from './public-api';

/** Build page metadata from SEO settings in the database, with optional per-page overrides. */
export async function buildMetadata(pageKey: string, path: string, overrides: Partial<{ title: string; description: string; image: string | null; keywords: string | null }> = {}): Promise<Metadata> {
  const [seo, site] = await Promise.all([getSeo(pageKey), getSite()]);
  const name = site?.instituteName ?? 'Lycos Computer Education';
  const title = overrides.title || seo?.metaTitle || name;
  const description = overrides.description || seo?.metaDescription || site?.tagline || undefined;
  const image = overrides.image || seo?.ogImage || null;
  const keywords = overrides.keywords || seo?.keywords;
  return {
    title: { absolute: title },
    description,
    keywords: keywords ? keywords.split(',').map((k) => k.trim()) : undefined,
    alternates: { canonical: `${SITE_URL}${path}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}${path}`,
      siteName: name,
      type: 'website',
      locale: 'en_IN',
      images: image ? [{ url: image.startsWith('http') ? image : `${SITE_URL}${image}`, width: 1200, height: 630 }] : undefined,
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}
