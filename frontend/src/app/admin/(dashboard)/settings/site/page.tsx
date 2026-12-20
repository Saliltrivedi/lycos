'use client';

import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import SingletonForm from '@/components/admin/SingletonForm';
import { zs } from '@/lib/admin-schemas';

const hex = z.string().trim().regex(/^#([0-9a-fA-F]{6})$/, 'Use a 6-digit hex color, e.g. #4F46E5');
const links = z.array(z.object({ label: zs.req('Label', 60), href: zs.req('Link', 300) }));

const schema = z
  .object({
    instituteName: zs.req('Institute name', 150),
    tagline: zs.opt(200),
    logoLight: zs.url(),
    logoDark: zs.url(),
    favicon: zs.url(),
    primaryColor: hex,
    primaryDark: hex,
    secondaryColor: hex,
    accentColor: hex,
    backgroundColor: hex,
    textColor: hex,
    footerAbout: zs.opt(1000),
    copyrightText: zs.opt(300),
    headerMenu: links.max(12, 'Max 12 menu items'),
    footerLinks: links.max(20),
    headerCtaText: zs.req('Button text', 40),
    announcementBar: z.boolean(),
    maintenanceMode: z.boolean(),
    maintenanceMessage: zs.opt(500),
  });

const PICK = ['instituteName', 'tagline', 'logoLight', 'logoDark', 'favicon', 'primaryColor', 'primaryDark', 'secondaryColor', 'accentColor', 'backgroundColor', 'textColor', 'footerAbout', 'copyrightText', 'headerMenu', 'footerLinks', 'headerCtaText', 'announcementBar', 'maintenanceMode', 'maintenanceMessage'];

/** Relative luminance contrast ratio (WCAG). */
function contrast(a: string, b: string) {
  const lum = (h: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return null;
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}

function Preview({ v }: { v: any }) {
  const ok = (c: string | undefined) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : undefined);
  const ratio = contrast(v.textColor, v.backgroundColor);
  const btnRatio = contrast('#ffffff', v.primaryColor);
  return (
    <div className="mt-4">
      <div className="small fw-bold text-muted mb-2">Live preview</div>
      <div className="rounded-4 overflow-hidden border" style={{ background: ok(v.backgroundColor), color: ok(v.textColor) }}>
        <div className="p-4" style={{ background: `linear-gradient(135deg, ${ok(v.primaryDark)} 0%, ${ok(v.primaryColor)} 60%, ${ok(v.secondaryColor)} 130%)`, color: '#fff' }}>
          <div className="text-uppercase small fw-bold" style={{ color: ok(v.accentColor), letterSpacing: '.12em' }}>Admissions open</div>
          <div className="h3 fw-800 mb-1">{v.instituteName || 'Institute name'}</div>
          <div className="opacity-75 mb-3">{v.tagline}</div>
          <span className="btn btn-sm" style={{ background: ok(v.accentColor), color: '#1E1B4B', fontWeight: 700 }}>{v.headerCtaText || 'Enquire now'}</span>
        </div>
        <div className="p-4 d-flex flex-wrap gap-3 align-items-center">
          <span className="btn btn-sm" style={{ background: ok(v.primaryColor), color: '#fff' }}>Primary button</span>
          <span className="btn btn-sm" style={{ border: `1.5px solid ${ok(v.primaryColor)}`, color: ok(v.primaryColor) }}>Outline</span>
          <span className="badge rounded-pill" style={{ background: ok(v.secondaryColor) }}>Badge</span>
          <span>Body text on the page background.</span>
        </div>
      </div>
      <div className="small mt-2 d-flex flex-wrap gap-3">
        {ratio && <span className={ratio >= 4.5 ? 'text-success' : 'text-danger'}>Text contrast {ratio.toFixed(1)}:1 {ratio >= 4.5 ? '✓ AA' : '✗ below AA (4.5:1)'}</span>}
        {btnRatio && <span className={btnRatio >= 4.5 ? 'text-success' : 'text-warning'}>White on primary {btnRatio.toFixed(1)}:1 {btnRatio >= 4.5 ? '✓ AA' : btnRatio >= 3 ? '(AA large text only)' : '✗ low'}</span>}
      </div>
    </div>
  );
}

export default function SiteSettingsPage() {
  const qc = useQueryClient();
  // Keep the admin shell (logo, name) in sync after saving.
  useEffect(() => () => void qc.invalidateQueries({ queryKey: ['settings-site'] }), [qc]);
  return (
    <RequireRole roles={[]}>
      <PageHeader title="Website settings" subtitle="Brand, colours, navigation and maintenance mode. Changes go live on the public site within seconds." />
      <SingletonForm
        endpoint="/admin/settings/site"
        schema={schema}
        toForm={(d) => ({ ...Object.fromEntries(PICK.map((k) => [k, d[k] ?? (k === 'headerMenu' || k === 'footerLinks' ? [] : k === 'announcementBar' || k === 'maintenanceMode' ? false : '')])) })}
        fields={[
          { name: 'h1', label: 'Brand', type: 'heading' },
          { name: 'instituteName', label: 'Institute name', type: 'text', required: true, col: 6 },
          { name: 'tagline', label: 'Tagline', type: 'text', col: 6 },
          { name: 'logoLight', label: 'Logo (for light backgrounds)', type: 'image', col: 4, folder: 'brand' },
          { name: 'logoDark', label: 'Logo (for dark backgrounds)', type: 'image', col: 4, folder: 'brand' },
          { name: 'favicon', label: 'Favicon (square, 256px+)', type: 'image', col: 4, folder: 'brand', square: true },
          { name: 'h2', label: 'Theme colours', type: 'heading' },
          { name: 'primaryColor', label: 'Primary', type: 'color', col: 4 },
          { name: 'primaryDark', label: 'Primary dark', type: 'color', col: 4 },
          { name: 'secondaryColor', label: 'Secondary', type: 'color', col: 4 },
          { name: 'accentColor', label: 'Accent', type: 'color', col: 4 },
          { name: 'backgroundColor', label: 'Background', type: 'color', col: 4 },
          { name: 'textColor', label: 'Text', type: 'color', col: 4 },
          { name: 'h3', label: 'Header & navigation', type: 'heading' },
          { name: 'headerCtaText', label: 'Header button text', type: 'text', col: 6, required: true },
          { name: 'announcementBar', label: 'Show announcement ticker above header', type: 'switch', col: 6 },
          { name: 'headerMenu', label: 'Header menu', type: 'repeater', addLabel: 'Add menu item', subfields: [{ name: 'label', label: 'Label' }, { name: 'href', label: 'Link', placeholder: '/courses' }] },
          { name: 'h4', label: 'Footer', type: 'heading' },
          { name: 'footerAbout', label: 'Footer about text', type: 'textarea', rows: 3 },
          { name: 'footerLinks', label: 'Footer quick links', type: 'repeater', addLabel: 'Add link', subfields: [{ name: 'label', label: 'Label' }, { name: 'href', label: 'Link', placeholder: '/verify-certificate' }] },
          { name: 'copyrightText', label: 'Copyright text', type: 'text', help: 'Use {year} for the current year.' },
          { name: 'h5', label: 'Maintenance mode', type: 'heading' },
          { name: 'maintenanceMode', label: 'Maintenance mode (public site shows a notice; admin keeps working)', type: 'switch' },
          { name: 'maintenanceMessage', label: 'Maintenance message', type: 'textarea', rows: 2, showIf: (v) => v.maintenanceMode },
        ]}
      >
        {(v) => <Preview v={v} />}
      </SingletonForm>
    </RequireRole>
  );
}
