import Link from 'next/link';
import { BsEnvelope, BsFacebook, BsGeoAlt, BsInstagram, BsLinkedin, BsTelephone, BsTwitterX, BsYoutube, BsClock } from 'react-icons/bs';
import type { ContactSettings, SiteSettings } from '@/types';
import { telLink } from '@/lib/utils';
import SmartLink from './SmartLink';

export default function Footer({
  site,
  contact,
  courses,
}: {
  site: SiteSettings | null;
  contact: ContactSettings | null;
  courses: { title: string; slug: string }[];
}) {
  const name = site?.instituteName ?? '';
  const socials = [
    { href: contact?.facebook, icon: <BsFacebook />, label: 'Facebook' },
    { href: contact?.instagram, icon: <BsInstagram />, label: 'Instagram' },
    { href: contact?.youtube, icon: <BsYoutube />, label: 'YouTube' },
    { href: contact?.linkedin, icon: <BsLinkedin />, label: 'LinkedIn' },
    { href: contact?.twitter, icon: <BsTwitterX />, label: 'X' },
  ].filter((s) => s.href);

  return (
    <footer className="site-footer pt-5">
      <div className="container pt-4 pb-4 position-relative">
        <div className="row g-5">
          <div className="col-lg-4">
            {site?.logoDark ? (
              <img src={site.logoDark} alt={name} className="footer-logo mb-4" width={118} height={64} loading="lazy" />
            ) : (
              <h2 className="h4 text-white fw-800 mb-4">{name}</h2>
            )}
            {site?.footerAbout && <p className="mb-4">{site.footerAbout}</p>}
            {socials.length > 0 && (
              <div className="social d-flex gap-2">
                {socials.map((s) => (
                  <a key={s.label} href={s.href!} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
                    {s.icon}
                  </a>
                ))}
              </div>
            )}
          </div>
          <div className="col-6 col-lg-2">
            <h2>Quick links</h2>
            <ul className="footer-links">
              {(site?.footerLinks ?? site?.headerMenu ?? []).map((l) => (
                <li key={l.href + l.label}>
                  <SmartLink href={l.href}>{l.label}</SmartLink>
                </li>
              ))}
            </ul>
          </div>
          <div className="col-6 col-lg-3">
            <h2>Popular courses</h2>
            <ul className="footer-links">
              {courses.slice(0, 6).map((c) => (
                <li key={c.slug}>
                  <Link href={`/courses/${c.slug}`}>{c.title.split(':')[0]}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="col-lg-3">
            <h2>Get in touch</h2>
            <ul className="footer-links" style={{ gap: '0.9rem' }}>
              {contact?.address && (
                <li className="d-flex gap-2">
                  <BsGeoAlt className="flex-shrink-0 mt-1 text-accent" />
                  <span>
                    {contact.address}
                    {contact.city ? `, ${contact.city}` : ''}
                  </span>
                </li>
              )}
              {contact?.phones?.map((p) => (
                <li key={p} className="d-flex gap-2">
                  <BsTelephone className="flex-shrink-0 mt-1 text-accent" />
                  <a href={telLink(p)}>{p}</a>
                </li>
              ))}
              {contact?.emails?.map((e) => (
                <li key={e} className="d-flex gap-2">
                  <BsEnvelope className="flex-shrink-0 mt-1 text-accent" />
                  <a href={`mailto:${e}`} className="text-break">
                    {e}
                  </a>
                </li>
              ))}
              {contact?.workingHours && (
                <li className="d-flex gap-2">
                  <BsClock className="flex-shrink-0 mt-1 text-accent" />
                  <span>{contact.workingHours}</span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
      <div className="footer-bottom py-4 position-relative">
        <div className="container d-flex flex-wrap justify-content-between gap-2">
          <span>{site?.copyrightText ? site.copyrightText.replace(/\{year\}/g, String(new Date().getFullYear())) : `© ${new Date().getFullYear()} ${name}`}</span>
          <span className="d-flex gap-3">
            <Link href="/verify-certificate">Verify Certificate</Link>
            <Link href="/contact">Contact</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
