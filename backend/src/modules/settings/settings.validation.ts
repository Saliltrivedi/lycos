import { z } from 'zod';
import { zf } from '../crud/crudFactory';

const hex = z.string().trim().regex(/^#([0-9a-fA-F]{6})$/, 'Use a 6-digit hex color, e.g. #4F46E5');
const link = z.object({ label: zf.reqStr('Label', 60), href: zf.reqStr('Link', 300) });

export const siteSettingsSchema = z.object({
  instituteName: zf.reqStr('Institute name', 150),
  tagline: zf.optStr(200),
  logoLight: zf.url(),
  logoDark: zf.url(),
  favicon: zf.url(),
  primaryColor: hex,
  primaryDark: hex,
  secondaryColor: hex,
  accentColor: hex,
  backgroundColor: hex,
  textColor: hex,
  footerAbout: zf.optStr(1000),
  copyrightText: zf.optStr(300),
  headerMenu: z.array(link).max(12),
  footerLinks: z.array(link).max(20).optional(),
  headerCtaText: zf.reqStr('CTA text', 40),
  announcementBar: z.boolean(),
  maintenanceMode: z.boolean(),
  maintenanceMessage: zf.optStr(500),
});

const optUrl = zf.url();

export const contactSettingsSchema = z.object({
  address: zf.reqStr('Address', 500),
  city: zf.optStr(100),
  phones: z.array(z.string().trim().min(5).max(20)).max(5),
  emails: z.array(z.string().trim().email('Invalid email')).max(5),
  whatsapp: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{8,16}$/, 'Enter a valid WhatsApp number with country code')
    .nullish()
    .or(z.literal('')),
  whatsappMessage: zf.optStr(300),
  workingHours: zf.optStr(200),
  mapEmbedUrl: z
    .string()
    .trim()
    .max(2000)
    .refine(
      (v) => v === '' || /^https:\/\/(www\.|maps\.)?google\.[a-z.]+\/maps(\/embed|\?)/.test(v),
      'Paste the "src" URL from Google Maps → Share → Embed a map',
    )
    .nullish(),
  facebook: optUrl,
  instagram: optUrl,
  youtube: optUrl,
  linkedin: optUrl,
  twitter: optUrl,
});

export const seoSchema = z.object({
  metaTitle: zf.optStr(70),
  metaDescription: zf.optStr(170),
  keywords: zf.optStr(300),
  ogImage: zf.url(),
});
