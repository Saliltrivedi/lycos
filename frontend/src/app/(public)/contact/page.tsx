import type { Metadata } from 'next';
import { BsClock, BsEnvelope, BsGeoAlt, BsTelephone, BsWhatsapp, BsFacebook, BsInstagram, BsYoutube, BsLinkedin, BsTwitterX } from 'react-icons/bs';
import { fetchData, getContact } from '@/lib/public-api';
import { buildMetadata } from '@/lib/seo';
import type { CourseCard } from '@/types';
import { telLink, whatsappLink } from '@/lib/utils';
import PageHero from '@/components/public/PageHero';
import Reveal from '@/components/public/Reveal';
import EnquiryForm from '@/components/public/EnquiryForm';

export const revalidate = 300;

export function generateMetadata(): Promise<Metadata> {
  return buildMetadata('contact', '/contact');
}

export default async function ContactPage() {
  const [contact, courses] = await Promise.all([getContact(), fetchData<CourseCard[]>('/courses?limit=100', ['courses'])]);
  const wa = whatsappLink(contact?.whatsapp, contact?.whatsappMessage);
  const socials = [
    { href: contact?.facebook, icon: <BsFacebook />, label: 'Facebook' },
    { href: contact?.instagram, icon: <BsInstagram />, label: 'Instagram' },
    { href: contact?.youtube, icon: <BsYoutube />, label: 'YouTube' },
    { href: contact?.linkedin, icon: <BsLinkedin />, label: 'LinkedIn' },
    { href: contact?.twitter, icon: <BsTwitterX />, label: 'X' },
  ].filter((s) => s.href);

  const cards = [
    { icon: <BsGeoAlt size={22} />, title: 'Visit us', body: contact?.address ? <span>{contact.address}{contact.city ? `, ${contact.city}` : ''}</span> : null },
    { icon: <BsTelephone size={22} />, title: 'Call us', body: contact?.phones?.length ? contact.phones.map((p) => <a key={p} href={telLink(p)} className="d-block">{p}</a>) : null },
    { icon: <BsEnvelope size={22} />, title: 'Email us', body: contact?.emails?.length ? contact.emails.map((e) => <a key={e} href={`mailto:${e}`} className="d-block text-break">{e}</a>) : null },
    { icon: <BsClock size={22} />, title: 'Working hours', body: contact?.workingHours ? <span>{contact.workingHours}</span> : null },
  ].filter((c) => c.body);

  return (
    <>
      <PageHero title="Contact Us" subtitle="Have a question about courses, fees or batches? We’re happy to help." crumbs={[{ label: 'Contact' }]} eyebrow="GET IN TOUCH" />
      <section className="section section-soft pt-4">
        <div className="container">
          <div className="row g-4 mb-5">
            {cards.map((c, i) => (
              <Reveal key={c.title} className="col-sm-6 col-lg-3" delay={i * 0.06}>
                <div className="card-lift info-card">
                  <div className="icon-tile">{c.icon}</div>
                  <h2 className="h6 fw-800 mt-3 mb-2">{c.title}</h2>
                  <div className="text-muted">{c.body}</div>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="row g-4">
            <Reveal className="col-lg-7">
              <div className="detail-block h-100 mb-0">
                <span className="eyebrow">SEND AN ENQUIRY</span>
                <h2 className="section-title fs-2">We&rsquo;ll call you back</h2>
                <p className="text-muted mb-4">Fill in the form and our counsellor will get in touch within one working day.</p>
                <EnquiryForm courses={(courses ?? []).map((c) => ({ id: c.id, title: c.title }))} source="contact" />
              </div>
            </Reveal>
            <Reveal className="col-lg-5 d-flex flex-column gap-4" delay={0.1}>
              {contact?.mapEmbedUrl && (
                <div className="map-frame flex-grow-1">
                  <iframe src={contact.mapEmbedUrl} title="Our location on Google Maps" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
                </div>
              )}
              <div className="detail-block mb-0">
                <h2 className="h5 fw-800 mb-3">Chat with us</h2>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {wa && (
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                      <BsWhatsapp /> WhatsApp us
                    </a>
                  )}
                  {contact?.phones?.[0] && (
                    <a href={telLink(contact.phones[0])} className="btn btn-outline-primary">
                      <BsTelephone /> Call now
                    </a>
                  )}
                </div>
                {socials.length > 0 && (
                  <div className="d-flex gap-2">
                    {socials.map((s) => (
                      <a key={s.label} href={s.href!} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="btn btn-light rounded-circle p-0" style={{ width: 42, height: 42 }}>
                        {s.icon}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
