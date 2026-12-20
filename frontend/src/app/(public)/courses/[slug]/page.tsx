import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  BsAward, BsBarChart, BsBook, BsBriefcase, BsCalendar3, BsCheck2Circle, BsClock, BsDisplay, BsJournalText,
  BsLightbulb, BsMortarboard, BsPatchQuestion, BsPersonCheck, BsStars, BsChatDots, BsTag,
} from 'react-icons/bs';
import { fetchData } from '@/lib/public-api';
import { buildMetadata } from '@/lib/seo';
import { SITE_URL } from '@/lib/config';
import type { CourseCard as CourseCardT, CourseDetail } from '@/types';
import { formatINR, LEVEL_LABEL, MODE_LABEL, stripHtml } from '@/lib/utils';
import Img from '@/components/ui/Img';
import EnquireButton from '@/components/public/EnquireButton';
import ShareButtons from '@/components/public/ShareButtons';
import RichText from '@/components/public/RichText';
import CourseCard from '@/components/public/CourseCard';
import SectionHeading from '@/components/public/SectionHeading';
import WaveDivider from '@/components/public/WaveDivider';
import { FaqAccordion, SyllabusAccordion } from '@/components/public/Accordions';

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  const data = await fetchData<{ courses: { slug: string }[] }>('/sitemap-data', ['courses']);
  return (data?.courses ?? []).map((c) => ({ slug: c.slug }));
}

const getCourse = (slug: string) => fetchData<CourseDetail>(`/courses/${encodeURIComponent(slug)}`, ['courses']);

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = await getCourse(params.slug);
  if (!c) return { title: 'Course not found' };
  return buildMetadata('courses', `/courses/${c.slug}`, {
    title: c.metaTitle || c.title,
    description: c.metaDescription || c.shortDescription || stripHtml(c.description).slice(0, 160),
    image: c.ogImage || c.banner || c.thumbnail,
    keywords: c.metaKeywords,
  });
}

export default async function CourseDetailPage({ params }: { params: { slug: string } }) {
  const [course, related] = await Promise.all([getCourse(params.slug), fetchData<CourseCardT[]>(`/courses/${encodeURIComponent(params.slug)}/related`, ['courses'])]);
  if (!course) notFound();

  const hasDiscount = course.discountedFees != null && course.fees != null && course.discountedFees < course.fees;
  const price = hasDiscount ? course.discountedFees : (course.fees ?? course.discountedFees);
  const url = `${SITE_URL}/courses/${course.slug}`;
  const outcomes = course.learningOutcomes ?? [];
  const highlights = course.highlights ?? [];
  const careers = course.careerOpportunities ?? [];
  const faqs = course.faqs ?? [];

  const sections = [
    { id: 'overview', label: 'Overview', show: !!course.description },
    { id: 'syllabus', label: 'Syllabus', show: course.modules.length > 0 },
    { id: 'outcomes', label: 'What you’ll learn', show: outcomes.length > 0 },
    { id: 'highlights', label: 'Highlights', show: highlights.length > 0 },
    { id: 'eligibility', label: 'Eligibility', show: !!course.eligibility },
    { id: 'careers', label: 'Careers', show: careers.length > 0 },
    { id: 'faqs', label: 'FAQs', show: faqs.length > 0 },
  ].filter((s) => s.show);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.shortDescription || stripHtml(course.description).slice(0, 300),
    url,
    image: course.thumbnail ? `${SITE_URL}${course.thumbnail}` : undefined,
    provider: { '@type': 'EducationalOrganization', name: 'Lycos Computer Education', sameAs: SITE_URL },
    educationalLevel: LEVEL_LABEL[course.level],
    timeRequired: course.durationMonths ? `P${course.durationMonths}M` : undefined,
    offers: price != null ? { '@type': 'Offer', price, priceCurrency: 'INR', category: 'Paid', availability: 'https://schema.org/InStock' } : undefined,
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: course.mode === 'ONLINE' ? 'online' : course.mode === 'HYBRID' ? 'blended' : 'onsite' },
    syllabusSections: course.modules.map((m) => ({ '@type': 'Syllabus', name: m.title })),
  };
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Courses', item: `${SITE_URL}/courses` },
      { '@type': 'ListItem', position: 3, name: course.title, item: url },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, breadcrumbLd]) }} />

      <section className="page-hero mesh-bg pb-5">
        <div className="container">
          <div className="row">
            <div className="col-lg-8 pb-lg-5">
              <nav aria-label="Breadcrumb">
                <ol className="breadcrumb">
                  <li className="breadcrumb-item"><Link href="/">Home</Link></li>
                  <li className="breadcrumb-item"><Link href="/courses">Courses</Link></li>
                  <li className="breadcrumb-item active" aria-current="page">{course.title.split(':')[0]}</li>
                </ol>
              </nav>
              {course.category && (
                <Link href={`/courses?category=${course.category.slug}`} className="eyebrow on-dark">
                  {course.category.name}
                </Link>
              )}
              <h1>{course.title}</h1>
              {course.shortDescription && <p className="lead mt-3 mb-4">{course.shortDescription}</p>}
              <div className="course-hero-meta mb-4">
                {course.duration && <span className="chip"><BsClock /> {course.duration}</span>}
                <span className="chip"><BsBarChart /> {LEVEL_LABEL[course.level]}</span>
                <span className="chip"><BsDisplay /> {MODE_LABEL[course.mode]}</span>
                {price != null && <span className="chip"><BsTag /> {formatINR(price)}</span>}
              </div>
              <div className="d-flex flex-wrap gap-3">
                <EnquireButton className="btn btn-accent btn-lg" courseId={course.id} title={`Enroll in ${course.title.split(':')[0]}`}>
                  <BsMortarboard /> Enroll Now
                </EnquireButton>
                <EnquireButton className="btn btn-glass btn-lg" courseId={course.id} title={`Enquire about ${course.title.split(':')[0]}`}>
                  <BsChatDots /> Ask a question
                </EnquireButton>
              </div>
            </div>
          </div>
        </div>
      </section>
      <WaveDivider />

      {sections.length > 1 && (
        <nav className="course-nav" aria-label="Course sections">
          <div className="container">
            <div className="col-lg-8 d-flex overflow-auto">
              {sections.map((s) => (
                <a key={s.id} href={`#${s.id}`} className="nav-link">
                  {s.label}
                </a>
              ))}
            </div>
          </div>
        </nav>
      )}

      <section className="section section-soft pt-4">
        <div className="container">
          <div className="row g-4 flex-lg-row-reverse">
            <aside className="col-lg-4">
              <div className="sticky-sidebar course-sidebar">
                <div className="card-lift" style={{ transform: 'none' }}>
                  <div className="sidebar-media">
                    <Img src={course.thumbnail} alt={course.title} fill sizes="(max-width: 992px) 100vw, 400px" priority />
                  </div>
                  <div className="p-4">
                    {price != null ? (
                      <div className="d-flex align-items-baseline gap-2 mb-1">
                        <span className="price">{formatINR(price)}</span>
                        {hasDiscount && <span className="text-muted text-decoration-line-through">{formatINR(course.fees)}</span>}
                      </div>
                    ) : (
                      <div className="price fs-4 mb-1">Contact for fees</div>
                    )}
                    {hasDiscount && (
                      <div className="badge rounded-pill text-bg-success mb-3">
                        Save {formatINR((course.fees ?? 0) - (course.discountedFees ?? 0))}
                      </div>
                    )}
                    <dl className="my-3">
                      {course.duration && (<><dt><BsClock /> Duration</dt><dd>{course.duration}</dd></>)}
                      <dt><BsDisplay /> Mode</dt>
                      <dd>{MODE_LABEL[course.mode]}</dd>
                      <dt><BsBarChart /> Level</dt>
                      <dd>{LEVEL_LABEL[course.level]}</dd>
                      {course.eligibility && (<><dt><BsPersonCheck /> Eligibility</dt><dd>{course.eligibility}</dd></>)}
                      {course.batchTiming && (<><dt><BsCalendar3 /> Batches</dt><dd className="fw-semibold small">{course.batchTiming}</dd></>)}
                      <dt><BsAward /> Certificate</dt>
                      <dd>Yes, verifiable online</dd>
                    </dl>
                    <div className="d-grid gap-2 mb-3">
                      <EnquireButton className="btn btn-brand btn-lg" courseId={course.id} title={`Admission: ${course.title.split(':')[0]}`}>
                        <BsMortarboard /> Apply for Admission
                      </EnquireButton>
                      <EnquireButton className="btn btn-outline-primary" courseId={course.id} title={`Enquire about ${course.title.split(':')[0]}`}>
                        Enquire Now
                      </EnquireButton>
                    </div>
                    <ShareButtons url={url} title={course.title} />
                  </div>
                </div>
              </div>
            </aside>

            <div className="col-lg-8">
              {course.description && (
                <div id="overview" className="detail-block">
                  <h2><BsJournalText /> Course overview</h2>
                  <RichText html={course.description} />
                </div>
              )}
              {course.modules.length > 0 && (
                <div id="syllabus" className="detail-block">
                  <h2><BsBook /> Syllabus</h2>
                  <p className="text-muted">
                    {course.modules.length} modules · {course.modules.reduce((n, m) => n + m.topics.length, 0)} topics
                  </p>
                  <SyllabusAccordion modules={course.modules} />
                </div>
              )}
              {outcomes.length > 0 && (
                <div id="outcomes" className="detail-block">
                  <h2><BsLightbulb /> What you&rsquo;ll learn</h2>
                  <ul className="check-list row row-cols-md-2 g-2">
                    {outcomes.map((o) => (
                      <li key={o} className="col"><BsCheck2Circle /> {o}</li>
                    ))}
                  </ul>
                </div>
              )}
              {highlights.length > 0 && (
                <div id="highlights" className="detail-block">
                  <h2><BsStars /> Course highlights</h2>
                  <div className="pill-list">
                    {highlights.map((h) => (
                      <span key={h}><BsStars /> {h}</span>
                    ))}
                  </div>
                </div>
              )}
              {course.eligibility && (
                <div id="eligibility" className="detail-block">
                  <h2><BsPersonCheck /> Eligibility</h2>
                  <p className="mb-0 fs-5">{course.eligibility}</p>
                </div>
              )}
              {careers.length > 0 && (
                <div id="careers" className="detail-block">
                  <h2><BsBriefcase /> Career opportunities</h2>
                  <div className="pill-list">
                    {careers.map((c) => (
                      <span key={c}><BsBriefcase /> {c}</span>
                    ))}
                  </div>
                </div>
              )}
              {faqs.length > 0 && (
                <div id="faqs" className="detail-block">
                  <h2><BsPatchQuestion /> Frequently asked questions</h2>
                  <FaqAccordion faqs={faqs} />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {related && related.length > 0 && (
        <section className="section section-white">
          <div className="container">
            <SectionHeading eyebrow="KEEP EXPLORING" title="Related courses" />
            <div className="row g-4">
              {related.map((c) => (
                <div key={c.id} className="col-md-6 col-lg-4">
                  <CourseCard course={c} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
