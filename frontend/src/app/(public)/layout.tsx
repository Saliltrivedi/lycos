import { fetchData, getContact, getSite } from '@/lib/public-api';
import { whatsappLink } from '@/lib/utils';
import type { CourseCard } from '@/types';
import Header from '@/components/public/Header';
import Footer from '@/components/public/Footer';
import FloatingActions from '@/components/public/FloatingActions';
import EnquiryProvider from '@/components/public/EnquiryProvider';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [site, contact, courses] = await Promise.all([getSite(), getContact(), fetchData<CourseCard[]>('/courses?limit=100&sort=popular', ['courses'])]);

  if (site?.maintenanceMode) {
    return (
      <main className="maintenance mesh-bg">
        <div style={{ maxWidth: 560 }}>
          {site.logoDark && <img src={site.logoDark} alt={site.instituteName} height={90} width={167} className="mb-4" />}
          <h1 className="fw-800 mb-3">We&rsquo;ll be right back</h1>
          <p className="lead text-white-75">{site.maintenanceMessage ?? 'Our website is undergoing scheduled maintenance.'}</p>
          {contact?.phones?.[0] && <p className="mt-4 mb-0">Call us: <a className="text-white fw-bold" href={`tel:${contact.phones[0]}`}>{contact.phones[0]}</a></p>}
        </div>
      </main>
    );
  }

  const courseOptions = (courses ?? []).map((c) => ({ id: c.id, title: c.title }));
  return (
    <EnquiryProvider courses={courseOptions}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header site={site} contact={contact} />
      <main id="main">{children}</main>
      <Footer site={site} contact={contact} courses={(courses ?? []).filter((c) => c.isFeatured).concat((courses ?? []).filter((c) => !c.isFeatured))} />
      <FloatingActions whatsappHref={whatsappLink(contact?.whatsapp, contact?.whatsappMessage)} />
    </EnquiryProvider>
  );
}
