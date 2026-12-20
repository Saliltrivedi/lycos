import Link from 'next/link';
import WaveDivider from './WaveDivider';

export default function PageHero({
  title,
  subtitle,
  crumbs = [],
  children,
  eyebrow,
}: {
  title: string;
  subtitle?: string | null;
  crumbs?: { label: string; href?: string }[];
  children?: React.ReactNode;
  eyebrow?: string;
}) {
  const all = [{ label: 'Home', href: '/' }, ...crumbs];
  return (
    <>
      <section className="page-hero mesh-bg">
        <div className="container">
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb">
              {all.map((c, i) =>
                c.href && i < all.length - 1 ? (
                  <li key={c.label} className="breadcrumb-item">
                    <Link href={c.href}>{c.label}</Link>
                  </li>
                ) : (
                  <li key={c.label} className="breadcrumb-item active" aria-current="page">
                    {c.label}
                  </li>
                ),
              )}
            </ol>
          </nav>
          {eyebrow && <span className="eyebrow on-dark">{eyebrow}</span>}
          <h1>{title}</h1>
          {subtitle && <p className="lead mb-0 mt-3">{subtitle}</p>}
          {children}
        </div>
      </section>
      <WaveDivider />
    </>
  );
}
