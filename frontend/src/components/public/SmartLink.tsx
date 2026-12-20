import Link from 'next/link';
import { isExternal } from '@/lib/utils';

/** Renders admin-configured links: internal routes via next/link, external URLs in a new tab. "#enquire" opens the enquiry modal. */
export default function SmartLink({ href, className, children, ...rest }: { href: string; className?: string; children: React.ReactNode } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  if (isExternal(href)) {
    return (
      <a href={href} className={className} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  }
  if (href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:')) {
    return (
      <a href={href} className={className} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} {...rest}>
      {children}
    </Link>
  );
}
