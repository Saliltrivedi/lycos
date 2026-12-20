'use client';

import { z } from 'zod';
import PageHeader from '@/components/admin/PageHeader';
import RequireRole from '@/components/admin/RequireRole';
import SingletonForm from '@/components/admin/SingletonForm';
import { zs } from '@/lib/admin-schemas';

const schema = z.object({
  address: zs.req('Address', 500),
  city: zs.opt(100),
  phones: zs.list().pipe(z.array(z.string().min(5, 'Phone looks too short').max(20)).max(5, 'Max 5 phone numbers')),
  emails: zs.list().pipe(z.array(z.string().email('One of the emails is invalid')).max(5, 'Max 5 emails')),
  whatsapp: z.preprocess((v) => (v === '' ? null : v), z.string().trim().regex(/^\+?[0-9 ]{8,16}$/, 'Enter a valid number with country code, e.g. +91 93696 86271').nullable()),
  whatsappMessage: zs.opt(300),
  workingHours: zs.opt(200),
  mapEmbedUrl: z.preprocess(
    (v) => (v === '' ? null : v),
    z.string().trim().max(2000).refine((v) => /^https:\/\/(www\.|maps\.)?google\.[a-z.]+\/maps(\/embed|\?)/.test(v), 'Paste the "src" URL from Google Maps → Share → Embed a map').nullable(),
  ),
  facebook: zs.url(),
  instagram: zs.url(),
  youtube: zs.url(),
  linkedin: zs.url(),
  twitter: zs.url(),
});

/** Accept either a bare embed URL or the whole <iframe> snippet Google gives you. */
const extractSrc = (v: string | null) => {
  if (!v) return v;
  const m = v.match(/src="([^"]+)"/);
  return m ? m[1]! : v;
};

export default function ContactSettingsPage() {
  return (
    <RequireRole roles={['ADMIN']}>
      <PageHeader title="Contact settings" subtitle="Shown in the header, footer, contact page, WhatsApp button and enquiry emails." />
      <SingletonForm
        endpoint="/admin/settings/contact"
        schema={schema}
        toForm={(d) => ({ ...d, phones: d.phones ?? [], emails: d.emails ?? [] })}
        toPayload={(v) => ({ ...v, mapEmbedUrl: extractSrc(v.mapEmbedUrl) ?? null })}
        fields={[
          { name: 'h1', label: 'Address & hours', type: 'heading' },
          { name: 'address', label: 'Street address', type: 'textarea', rows: 2, required: true, col: 8 },
          { name: 'city', label: 'City / state', type: 'text', col: 4 },
          { name: 'workingHours', label: 'Working hours', type: 'text', placeholder: 'Mon – Sat: 8:00 AM – 8:00 PM' },
          { name: 'h2', label: 'Phone, email & WhatsApp', type: 'heading' },
          { name: 'phones', label: 'Phone numbers', type: 'list', col: 6, addLabel: 'Add phone', help: 'The first number is used for the "Call" buttons.' },
          { name: 'emails', label: 'Email addresses', type: 'list', col: 6, addLabel: 'Add email', help: 'The first email receives new enquiry notifications (unless set in server config).' },
          { name: 'whatsapp', label: 'WhatsApp number', type: 'text', col: 6, placeholder: '+91 93696 86271' },
          { name: 'whatsappMessage', label: 'WhatsApp pre-filled message', type: 'text', col: 6 },
          { name: 'h3', label: 'Google Map', type: 'heading' },
          { name: 'mapEmbedUrl', label: 'Map embed URL', type: 'textarea', rows: 2, help: 'Google Maps → Share → Embed a map → copy HTML. You can paste the whole <iframe> code; we keep only the link.' },
          { name: 'h4', label: 'Social links', type: 'heading' },
          { name: 'facebook', label: 'Facebook', type: 'text', col: 6, placeholder: 'https://facebook.com/…' },
          { name: 'instagram', label: 'Instagram', type: 'text', col: 6, placeholder: 'https://instagram.com/…' },
          { name: 'youtube', label: 'YouTube', type: 'text', col: 6, placeholder: 'https://youtube.com/@…' },
          { name: 'linkedin', label: 'LinkedIn', type: 'text', col: 6 },
          { name: 'twitter', label: 'X / Twitter', type: 'text', col: 6 },
        ]}
      >
        {(v) => {
          const src = extractSrc(v.mapEmbedUrl);
          return src && /^https:\/\/(www\.|maps\.)?google\./.test(src) ? (
            <div className="mt-3">
              <div className="small fw-bold text-muted mb-2">Map preview</div>
              <iframe src={src} title="Map preview" className="w-100 rounded-3 border" style={{ height: 260 }} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
          ) : null;
        }}
      </SingletonForm>
    </RequireRole>
  );
}
