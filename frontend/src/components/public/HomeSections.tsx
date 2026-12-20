import Link from 'next/link';
import { BsArrowRight, BsCheck2Circle, BsTelephone, BsEnvelope, BsGeoAlt, BsMortarboard } from 'react-icons/bs';
import type { Announcement, Banner, ContactSettings, CourseCard as CourseCardT, GalleryItem, HomeSection, Statistic, Testimonial, WhyItem } from '@/types';
import { DynamicIcon } from '@/lib/icons';
import { telLink } from '@/lib/utils';
import Img from '@/components/ui/Img';
import HeroSlider from './HeroSlider';
import SectionHeading from './SectionHeading';
import CourseCard from './CourseCard';
import Reveal from './Reveal';
import StatsCounter from './StatsCounter';
import TestimonialsSlider from './TestimonialsSlider';
import AnnouncementCard from './AnnouncementCard';
import GalleryGrid from './GalleryGrid';
import EnquireButton from './EnquireButton';
import EnquiryForm from './EnquiryForm';
import RichText from './RichText';
import SmartLink from './SmartLink';
import WaveDivider from './WaveDivider';

type Ctx = { contact: ContactSettings | null; bg: string };

/** Maps a home section key (configured in admin) to its component. Unknown keys render nothing. */
export function renderSection(s: HomeSection<any>, ctx: Ctx) {
  switch (s.key) {
    case 'hero':
      return (
        <>
          <HeroSlider banners={s.data as Banner[]} phone={ctx.contact?.phones?.[0]} glassTitle={s.content?.glassTitle} glassText={s.content?.glassText} />
          <WaveDivider className={ctx.bg === 'section-white' ? 'to-white' : ''} />
        </>
      );
    case 'intro':
      return <IntroSection s={s} bg={ctx.bg} />;
    case 'featuredCourses':
      return (s.data as CourseCardT[]).length ? (
        <section className={`section ${ctx.bg}`} id="courses">
          <div className="container">
            <SectionHeading
              eyebrow={s.eyebrow}
              title={s.title}
              subtitle={s.subtitle}
              center={false}
              action={
                <Link href="/courses" className="btn btn-outline-primary">
                  View all courses <BsArrowRight />
                </Link>
              }
            />
            <div className="row g-4">
              {(s.data as CourseCardT[]).map((c, i) => (
                <Reveal key={c.id} className="col-md-6 col-lg-4" delay={(i % 3) * 0.08}>
                  <CourseCard course={c} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null;
    case 'whyChooseUs':
      return (s.data as WhyItem[]).length ? (
        <section className={`section ${ctx.bg}`}>
          <div className="container">
            <SectionHeading eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} />
            <div className="row g-4">
              {(s.data as WhyItem[]).map((w, i) => (
                <Reveal key={w.id} className="col-md-6 col-lg-4" delay={(i % 3) * 0.08}>
                  <div className="card-lift feature-card">
                    <div className="icon-tile">
                      <DynamicIcon name={w.icon} size={26} />
                    </div>
                    <h3>{w.title}</h3>
                    <p>{w.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null;
    case 'statistics':
      return (s.data as Statistic[]).length ? (
        <section className={`section py-5 ${ctx.bg}`}>
          <div className="container">
            <div className="stats-band mesh-bg">
              {(s.eyebrow || s.title) && (
                <div className="text-center mb-5">
                  {s.eyebrow && <span className="eyebrow on-dark">{s.eyebrow}</span>}
                  {s.title && <h2 className="section-title text-white mb-0">{s.title}</h2>}
                </div>
              )}
              <StatsCounter items={(s.data as Statistic[]).map((st) => ({ ...st, icon: <DynamicIcon name={st.icon} size={24} /> }))} />
            </div>
          </div>
        </section>
      ) : null;
    case 'testimonials':
      return (s.data as Testimonial[]).length ? (
        <section className={`section ${ctx.bg}`}>
          <div className="container">
            <SectionHeading eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} />
            <TestimonialsSlider items={s.data as Testimonial[]} />
          </div>
        </section>
      ) : null;
    case 'announcements':
      return (s.data as Announcement[]).length ? (
        <section className={`section ${ctx.bg}`}>
          <div className="container">
            <SectionHeading
              eyebrow={s.eyebrow}
              title={s.title}
              subtitle={s.subtitle}
              center={false}
              action={
                <Link href="/announcements" className="btn btn-outline-primary">
                  All announcements <BsArrowRight />
                </Link>
              }
            />
            <div className="row g-4">
              {(s.data as Announcement[]).map((a, i) => (
                <Reveal key={a.id} className="col-md-6 col-lg-4" delay={i * 0.08}>
                  <AnnouncementCard item={a} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null;
    case 'gallery':
      return (s.data as GalleryItem[]).length ? (
        <section className={`section ${ctx.bg}`}>
          <div className="container">
            <SectionHeading
              eyebrow={s.eyebrow}
              title={s.title}
              subtitle={s.subtitle}
              center={false}
              action={
                <Link href="/gallery" className="btn btn-outline-primary">
                  View full gallery <BsArrowRight />
                </Link>
              }
            />
            <GalleryGrid initialItems={(s.data as GalleryItem[]).slice(0, 8)} preview />
          </div>
        </section>
      ) : null;
    case 'cta':
      return (
        <section className={`section py-5 ${ctx.bg}`}>
          <div className="container">
            <Reveal className="cta-band mesh-bg text-center text-lg-start position-relative">
              <span className="cta-orb" style={{ width: 280, height: 280, right: -60, top: -80 }} aria-hidden="true" />
              <div className="row align-items-center g-4">
                <div className="col-lg-7">
                  {s.eyebrow && <span className="eyebrow on-dark">{s.eyebrow}</span>}
                  <h2 className="section-title text-white">{s.title}</h2>
                  {s.subtitle && <p className="lead text-white-75 mb-0">{s.subtitle}</p>}
                </div>
                <div className="col-lg-5 d-flex flex-wrap gap-3 justify-content-center justify-content-lg-end">
                  <EnquireButton className="btn btn-accent btn-lg" title="Apply for admission">
                    <BsMortarboard /> {s.content?.primaryText ?? 'Apply for Admission'}
                  </EnquireButton>
                  <EnquireButton className="btn btn-glass btn-lg">{s.content?.secondaryText ?? 'Enquire Now'}</EnquireButton>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      );
    case 'enquiry':
      return <EnquirySection s={s} contact={ctx.contact} bg={ctx.bg} />;
    default:
      return null;
  }
}

function IntroSection({ s, bg }: { s: HomeSection; bg: string }) {
  const c = s.content ?? {};
  return (
    <section className={`section ${bg}`}>
      <div className="container">
        <div className="row g-5 align-items-center">
          <Reveal className="col-lg-6">
            <div className="media-stack me-lg-4">
              <div className="media-main">
                <Img src={c.image} alt={s.title ?? ''} fill sizes="(max-width: 992px) 100vw, 600px" />
              </div>
              {c.badgeValue && (
                <div className="media-badge">
                  <span className="value">{c.badgeValue}</span>
                  <span className="label">{c.badgeLabel}</span>
                </div>
              )}
            </div>
          </Reveal>
          <Reveal className="col-lg-6" delay={0.1}>
            {s.eyebrow && <span className="eyebrow">{s.eyebrow}</span>}
            {s.title && <h2 className="section-title">{s.title}</h2>}
            {s.subtitle && <p className="lead fw-semibold text-body mb-3">{s.subtitle}</p>}
            <RichText html={c.body} className="mb-4" />
            {c.buttonText && c.buttonLink && (
              <SmartLink href={c.buttonLink} className="btn btn-brand btn-lg">
                {c.buttonText} <BsArrowRight />
              </SmartLink>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function EnquirySection({ s, contact, bg }: { s: HomeSection<{ id: string; title: string }[]>; contact: ContactSettings | null; bg: string }) {
  return (
    <section className={`section ${bg}`} id="enquire-section">
      <div className="container">
        <Reveal className="enquiry-panel">
          <div className="row g-0">
            <div className="col-lg-5 mesh-bg enquiry-aside">
              {s.eyebrow && <span className="eyebrow on-dark">{s.eyebrow}</span>}
              <h2 className="section-title text-white">{s.title}</h2>
              {s.subtitle && <p className="text-white-75 mb-4">{s.subtitle}</p>}
              <ul className="list-unstyled d-grid gap-3 mb-4">
                {['Free career counselling', 'Flexible batch timings', 'Easy fee instalments'].map((t) => (
                  <li key={t} className="d-flex gap-2 align-items-center">
                    <BsCheck2Circle className="text-accent" /> {t}
                  </li>
                ))}
              </ul>
              <div className="d-grid gap-3">
                {contact?.phones?.[0] && (
                  <div className="contact-line">
                    <span className="ic"><BsTelephone /></span>
                    <span><span className="small text-white-75 d-block">Call us</span><a className="text-white fw-bold" href={telLink(contact.phones[0])}>{contact.phones[0]}</a></span>
                  </div>
                )}
                {contact?.emails?.[0] && (
                  <div className="contact-line">
                    <span className="ic"><BsEnvelope /></span>
                    <span className="min-w-0"><span className="small text-white-75 d-block">Email</span><a className="text-white fw-bold text-break" href={`mailto:${contact.emails[0]}`}>{contact.emails[0]}</a></span>
                  </div>
                )}
                {contact?.address && (
                  <div className="contact-line">
                    <span className="ic"><BsGeoAlt /></span>
                    <span><span className="small text-white-75 d-block">Visit us</span><span className="fw-semibold">{contact.address}{contact.city ? `, ${contact.city}` : ''}</span></span>
                  </div>
                )}
              </div>
            </div>
            <div className="col-lg-7 enquiry-form-wrap">
              <EnquiryForm courses={s.data ?? []} source="home" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
