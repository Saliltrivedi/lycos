'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Offcanvas } from 'react-bootstrap';
import { BsList, BsMegaphone, BsTelephone, BsEnvelope, BsChatDots } from 'react-icons/bs';
import type { ContactSettings, SiteSettings } from '@/types';
import { telLink } from '@/lib/utils';
import { useEnquiry } from './EnquiryProvider';

export default function Header({ site, contact }: { site: SiteSettings | null; contact: ContactSettings | null }) {
  const pathname = usePathname();
  const { open } = useEnquiry();
  const [solid, setSolid] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  const menu = site?.headerMenu ?? [];
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const name = site?.instituteName ?? 'Home';
  const ticker = site?.announcementBar ? (site.ticker ?? []) : [];
  const phone = contact?.phones?.[0];
  const email = contact?.emails?.[0];

  return (
    <header className={`site-header ${solid ? 'is-solid' : ''}`}>
      {(ticker.length > 0 || phone) && (
        <div className="top-bar d-none d-md-block">
          <div className="container h-100 d-flex align-items-center gap-4">
            {ticker.length > 0 && (
              <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0">
                <span className="badge-new d-inline-flex align-items-center gap-1">
                  <BsMegaphone /> NEW
                </span>
                <div className="ticker flex-grow-1">
                  <div className="ticker-track">
                    {ticker.map((t) => (
                      <Link key={t.id} href={`/announcements/${t.slug}`}>
                        {t.title}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div className="d-flex gap-4 ms-auto flex-shrink-0">
              {phone && (
                <a href={telLink(phone)} className="d-inline-flex align-items-center gap-2">
                  <BsTelephone /> {phone}
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="d-none d-lg-inline-flex align-items-center gap-2">
                  <BsEnvelope /> {email}
                </a>
              )}
            </div>
          </div>
        </div>
      )}
      <nav className="navbar navbar-expand-lg" aria-label="Main navigation">
        <div className="container">
          <Link href="/" className="navbar-brand py-0" aria-label={`${name}: home`}>
            {site?.logoDark && <img src={site.logoDark} alt={name} className="brand-logo-dark" width={111} height={60} />}
            {site?.logoLight && <img src={site.logoLight} alt={name} className="brand-logo-light" width={93} height={50} />}
            {!site?.logoLight && !site?.logoDark && <span className="fw-800 text-white">{name}</span>}
          </Link>
          <ul className="navbar-nav mx-auto d-none d-lg-flex">
            {menu.map((m) => (
              <li className="nav-item" key={m.href + m.label}>
                <Link href={m.href} className={`nav-link ${isActive(m.href) ? 'active' : ''}`} aria-current={isActive(m.href) ? 'page' : undefined}>
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="d-flex align-items-center gap-2">
            <button type="button" className="btn btn-accent d-none d-sm-inline-flex" onClick={() => open()}>
              <BsChatDots /> {site?.headerCtaText ?? 'Enquire Now'}
            </button>
            <button type="button" className="menu-toggle d-lg-none" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
              <BsList size={24} />
            </button>
          </div>
        </div>
      </nav>

      <Offcanvas show={menuOpen} onHide={() => setMenuOpen(false)} placement="end" className="offcanvas-menu" aria-labelledby="mobile-menu-title">
        <Offcanvas.Header closeButton>
          <Offcanvas.Title id="mobile-menu-title">
            {site?.logoLight ? <img src={site.logoLight} alt={name} height={44} width={81} /> : name}
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="d-flex flex-column">
          <nav aria-label="Mobile navigation">
            {menu.map((m) => (
              <Link key={m.href + m.label} href={m.href} className={`nav-link ${isActive(m.href) ? 'active' : ''}`}>
                {m.label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto pt-4 d-grid gap-2">
            <button type="button" className="btn btn-brand btn-lg" onClick={() => { setMenuOpen(false); open(); }}>
              {site?.headerCtaText ?? 'Enquire Now'}
            </button>
            {phone && (
              <a href={telLink(phone)} className="btn btn-outline-primary">
                <BsTelephone /> Call {phone}
              </a>
            )}
          </div>
        </Offcanvas.Body>
      </Offcanvas>
    </header>
  );
}
