import type { Metadata, Viewport } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import '@/styles/custom.scss';
import { REVEAL_SCRIPT } from '@/components/public/Reveal';
import { SITE_URL } from '@/lib/config';
import { getSite } from '@/lib/public-api';
import { themeCss } from '@/lib/theme';
import ToastProvider from '@/components/ui/ToastProvider';

const heading = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['500', '600', '700', '800'], variable: '--font-heading', display: 'swap' });
const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const name = site?.instituteName ?? 'Lycos Computer Education';
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: name, template: `%s | ${name}` },
    description: site?.tagline ?? undefined,
    applicationName: name,
    icons: site?.favicon ? { icon: site.favicon, apple: site.favicon } : undefined,
    formatDetection: { telephone: true },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const site = await getSite();
  return { themeColor: site?.primaryDark ?? '#1E1B4B', width: 'device-width', initialScale: 1 };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <html lang="en-IN" className={`${heading.variable} ${body.variable}`}>
      <head>
        <style id="brand-theme" dangerouslySetInnerHTML={{ __html: themeCss(site) }} />
        <noscript>
          <style>{`.reveal{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </head>
      <body>
        {children}
        <ToastProvider />
        <script dangerouslySetInnerHTML={{ __html: REVEAL_SCRIPT }} />
      </body>
    </html>
  );
}
