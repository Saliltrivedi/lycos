import type { Metadata } from 'next';
import { BsBullseye, BsEye, BsFacebook, BsInstagram, BsLinkedin, BsTwitterX, BsQuote } from 'react-icons/bs';
import { fetchData } from '@/lib/public-api';
import { buildMetadata } from '@/lib/seo';
import type { AboutData, Faculty } from '@/types';
import { DynamicIcon } from '@/lib/icons';
import PageHero from '@/components/public/PageHero';
import SectionHeading from '@/components/public/SectionHeading';
import Reveal from '@/components/public/Reveal';
import RichText from '@/components/public/RichText';
import StatsCounter from '@/components/public/StatsCounter';
import Img from '@/components/ui/Img';
import EmptyState from '@/components/ui/EmptyState';

export const revalidate = 300;

export function generateMetadata(): Promise<Metadata> {
  return buildMetadata('about', '/about');
}

export default async function AboutPage() {
  const [about, faculty] = await Promise.all([fetchData<AboutData>('/about', ['about']), fetchData<Faculty[]>('/faculty', ['about'])]);

  if (!about) {
    return (
      <>
        <PageHero title="About Us" crumbs={[{ label: 'About' }]} />
        <div className="container section">
          <EmptyState title="Content unavailable" message="Please try again in a moment." />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHero title={about.introTitle ?? 'About Us'} crumbs={[{ label: 'About Us' }]} eyebrow="ABOUT US" />

      {/* Introduction */}
      <section className="section section-soft pt-4">
        <div className="container">
          <div className="row g-5 align-items-center">
            <Reveal className="col-lg-6">
              <div className="media-stack me-lg-4">
                <div className="media-main">
                  <Img src={about.introImage} alt={about.introTitle ?? 'Our institute'} fill sizes="(max-width: 992px) 100vw, 600px" priority />
                </div>
              </div>
            </Reveal>
            <Reveal className="col-lg-6" delay={0.1}>
              <span className="eyebrow">WHO WE ARE</span>
              <h2 className="section-title">{about.introTitle}</h2>
              <RichText html={about.introContent} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* Mission & vision */}
      {(about.mission || about.vision) && (
        <section className="section section-white">
          <div className="container">
            <SectionHeading eyebrow="PURPOSE" title="Our mission & vision" />
            <div className="row g-4">
              {about.mission && (
                <Reveal className="col-md-6">
                  <div className="mv-card mission">
                    <div className="mv-icon"><BsBullseye size={30} /></div>
                    <h3 className="h4 fw-800">Our Mission</h3>
                    <p className="mb-0 fs-5">{about.mission}</p>
                  </div>
                </Reveal>
              )}
              {about.vision && (
                <Reveal className="col-md-6" delay={0.1}>
                  <div className="mv-card vision">
                    <div className="mv-icon"><BsEye size={30} /></div>
                    <h3 className="h4 fw-800">Our Vision</h3>
                    <p className="mb-0 fs-5">{about.vision}</p>
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        </section>
      )}

      {/* History + achievements timeline */}
      <section className="section section-soft">
        <div className="container">
          <div className="row g-5">
            <Reveal className="col-lg-6">
              <span className="eyebrow">OUR STORY</span>
              <h2 className="section-title">{about.historyTitle ?? 'Our journey'}</h2>
              <RichText html={about.historyContent} className="mb-4" />
              {about.historyImage && (
                <div className="media-main rounded-4 overflow-hidden position-relative shadow" style={{ aspectRatio: '16/10' }}>
                  <Img src={about.historyImage} alt="" fill sizes="(max-width: 992px) 100vw, 600px" />
                </div>
              )}
            </Reveal>
            {about.achievements.length > 0 && (
              <Reveal className="col-lg-6" delay={0.1}>
                <span className="eyebrow">MILESTONES</span>
                <h2 className="section-title mb-4">Achievements</h2>
                <div className="timeline">
                  {about.achievements.map((a) => (
                    <div key={a.id} className="tl-item">
                      <span className="tl-dot" aria-hidden="true" />
                      {a.year && <div className="tl-year">{a.year}</div>}
                      <h3 className="h5 fw-800 mb-1 d-flex align-items-center gap-2">
                        {a.icon && <DynamicIcon name={a.icon} size={18} className="text-brand" />} {a.title}
                      </h3>
                      {a.description && <p className="text-muted mb-0">{a.description}</p>}
                    </div>
                  ))}
                </div>
              </Reveal>
            )}
          </div>
        </div>
      </section>

      {about.statistics.length > 0 && (
        <section className="section section-soft pt-0">
          <div className="container">
            <div className="stats-band mesh-bg">
              <StatsCounter items={about.statistics.map((s) => ({ ...s, icon: <DynamicIcon name={s.icon} size={24} /> }))} />
            </div>
          </div>
        </section>
      )}

      {/* Director's message */}
      {about.directorMessage && (
        <section className="section section-white">
          <div className="container">
            <div className="row g-5 align-items-center">
              <Reveal className="col-md-5 col-lg-4">
                <div className="director-photo">
                  <Img src={about.directorPhoto} alt={about.directorName ?? 'Director'} fill sizes="(max-width: 768px) 100vw, 400px" />
                </div>
              </Reveal>
              <Reveal className="col-md-7 col-lg-8" delay={0.1}>
                <span className="eyebrow">DIRECTOR&rsquo;S MESSAGE</span>
                <BsQuote size={56} className="text-brand opacity-25 d-block mb-2" aria-hidden="true" />
                <RichText html={about.directorMessage} className="fs-5" />
                <div className="mt-4">
                  <div className="signature">{about.directorName}</div>
                  <div className="text-muted">{about.directorDesignation}</div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* Faculty */}
      {faculty && faculty.length > 0 && (
        <section className="section section-soft">
          <div className="container">
            <SectionHeading eyebrow="OUR TEAM" title="Meet our faculty" subtitle="Experienced trainers who care about every student’s progress." />
            <div className="row g-4">
              {faculty.map((f, i) => (
                <Reveal key={f.id} className="col-sm-6 col-lg-3" delay={(i % 4) * 0.07}>
                  <article className="card-lift faculty-card">
                    <div className="faculty-photo">
                      <Img src={f.photo} alt={f.name} fill sizes="(max-width: 576px) 100vw, 300px" />
                      <div className="socials">
                        {f.facebook && <a href={f.facebook} target="_blank" rel="noopener noreferrer" aria-label={`${f.name} on Facebook`}><BsFacebook /></a>}
                        {f.linkedin && <a href={f.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${f.name} on LinkedIn`}><BsLinkedin /></a>}
                        {f.twitter && <a href={f.twitter} target="_blank" rel="noopener noreferrer" aria-label={`${f.name} on X`}><BsTwitterX /></a>}
                        {f.instagram && <a href={f.instagram} target="_blank" rel="noopener noreferrer" aria-label={`${f.name} on Instagram`}><BsInstagram /></a>}
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="h5 fw-800 mb-1">{f.name}</h3>
                      <div className="text-brand fw-semibold small mb-2">{f.designation}</div>
                      <div className="small text-muted">
                        {[f.qualification, f.experience && `${f.experience} experience`].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Facilities */}
      {about.facilities.length > 0 && (
        <section className="section section-white">
          <div className="container">
            <SectionHeading eyebrow="INFRASTRUCTURE" title="Facilities built for learning" />
            <div className="row g-4">
              {about.facilities.map((f, i) => (
                <Reveal key={f.id} className="col-md-6 col-lg-3" delay={(i % 4) * 0.07}>
                  <article className="card-lift">
                    <div className="card-media">
                      <Img src={f.image} alt={f.title} fill sizes="(max-width: 768px) 100vw, 300px" />
                    </div>
                    <div className="p-4">
                      <h3 className="h6 fw-800 mb-2">{f.title}</h3>
                      {f.description && <p className="small text-muted mb-0">{f.description}</p>}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
