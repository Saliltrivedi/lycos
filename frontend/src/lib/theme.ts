import type { SiteSettings } from '@/types';

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex: string, amount: number) {
  const [r, g, b] = hexToRgb(hex);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount)));
  return `#${[f(r), f(g), f(b)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const valid = (v: string | undefined | null, fallback: string) => (v && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback);

/** CSS custom properties generated from Website Settings; they override Bootstrap's compile-time palette at runtime. */
export function themeCss(s: Partial<SiteSettings> | null): string {
  const primary = valid(s?.primaryColor, '#4F46E5');
  const dark = valid(s?.primaryDark, '#1E1B4B');
  const secondary = valid(s?.secondaryColor, '#06B6D4');
  const accent = valid(s?.accentColor, '#F59E0B');
  const bg = valid(s?.backgroundColor, '#F8FAFC');
  const text = valid(s?.textColor, '#0F172A');
  const rgb = (h: string) => hexToRgb(h).join(',');
  return `:root{
--brand-primary:${primary};--brand-primary-rgb:${rgb(primary)};--brand-primary-hover:${shade(primary, -0.12)};--brand-primary-soft:${shade(primary, 0.9)};
--brand-dark:${dark};--brand-dark-rgb:${rgb(dark)};
--brand-secondary:${secondary};--brand-secondary-rgb:${rgb(secondary)};
--brand-accent:${accent};--brand-accent-rgb:${rgb(accent)};--brand-accent-hover:${shade(accent, -0.1)};
--brand-bg:${bg};--brand-text:${text};
--bs-primary:${primary};--bs-primary-rgb:${rgb(primary)};--bs-link-color:${primary};--bs-link-color-rgb:${rgb(primary)};--bs-link-hover-color:${shade(primary, -0.15)};
--bs-secondary:${secondary};--bs-secondary-rgb:${rgb(secondary)};
--bs-warning:${accent};--bs-warning-rgb:${rgb(accent)};
--bs-body-bg:${bg};--bs-body-color:${text};--bs-emphasis-color:${text};
}`;
}
