import Reveal from './Reveal';

export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  center = true,
  dark,
  className = 'mb-5',
  action,
}: {
  eyebrow?: string | null;
  title?: string | null;
  subtitle?: string | null;
  center?: boolean;
  dark?: boolean;
  className?: string;
  action?: React.ReactNode;
}) {
  if (!eyebrow && !title && !subtitle) return null;
  return (
    <Reveal className={`${center ? 'text-center' : 'd-flex flex-wrap align-items-end justify-content-between gap-3'} ${className}`}>
      <div>
        {eyebrow && <span className={`eyebrow ${dark ? 'on-dark' : ''}`}>{eyebrow}</span>}
        {title && <h2 className={`section-title ${dark ? 'text-white' : ''}`}>{title}</h2>}
        {subtitle && <p className={`section-subtitle mb-0 ${dark ? 'text-white-75' : ''}`}>{subtitle}</p>}
      </div>
      {action}
    </Reveal>
  );
}
