import type { Metadata } from 'next';
import { Fragment } from 'react';
import { fetchData, getContact, getSite } from '@/lib/public-api';
import { buildMetadata } from '@/lib/seo';
import { SITE_URL } from '@/lib/config';
import type { HomeSection } from '@/types';
import { renderSection } from '@/components/public/HomeSections';
import EmptyState from '@/components/ui/EmptyState';

export const revalidate = 300;

export function generateMetadata(): Promise<Metadata> {
  return buildMetadata('home', '/');
}

export default async function HomePage() {
  const [home, contact, site] = await Promise.all([fetchData<{ sections: HomeSection<any>[] }>('/home', ['home', 'courses', 'gallery', 'announcements']), getContact(), getSite()]);
  const sections = home?.sections ?? [];

  // Alternate backgrounds between consecutive content sections (hero and stats manage their own).
  let alt = false;
  const bgFor = (key: string) => {
    if (key === 'hero') return !alt ? 'section-white' : 'section-soft'; // wave colour = next section's background
    alt = !alt;
    return alt ? 'section-white' : 'section-soft';
  };

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: site?.instituteName,
    url: SITE_URL,
    logo: site?.logoLight ? `${SITE_URL}${site.logoLight}` : undefined,
    telephone: contact?.phones?.[0],
    email: contact?.emails?.[0],
    address: contact?.address ? { '@type': 'PostalAddress', streetAddress: contact.address, addressLocality: contact.city ?? undefined, addressCountry: 'IN' } : undefined,
    sameAs: [contact?.facebook, contact?.instagram, contact?.youtube, contact?.linkedin, contact?.twitter].filter(Boolean),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
      {sections.length === 0 ? (
        <div className="container" style={{ paddingTop: 200, paddingBottom: 120 }}>
          <EmptyState title="Website content is loading" message="We could not load the page content right now. Please refresh in a moment." />
        </div>
      ) : (
        sections.map((s) => {
          const hasHeroFirst = sections[0]?.key === 'hero';
          // If the hero is disabled, keep space for the fixed header.
          const node = renderSection(s, { contact, bg: bgFor(s.key) });
          return <Fragment key={s.id}>{!hasHeroFirst && s === sections[0] ? <div style={{ height: 120 }} className="mesh-bg" /> : null}{node}</Fragment>;
        })
      )}
    </>
  );
}
