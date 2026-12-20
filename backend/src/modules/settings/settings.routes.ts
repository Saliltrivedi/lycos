import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authorize, ROLES } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { logActivity } from '../../utils/activity';
import { revalidateFrontend } from '../../utils/revalidate';
import { ok } from '../../utils/response';
import { updateSingleton } from '../../utils/singleton';
import { CONTACT_DEFAULTS, getContactSettings, getSiteSettings, SEO_PAGE_KEYS, SITE_DEFAULTS } from './settings.service';
import { contactSettingsSchema, seoSchema, siteSettingsSchema } from './settings.validation';

/** Mounted at /admin/settings */
export const adminSettingsRouter = Router();

adminSettingsRouter.get('/site', authorize(...ROLES.ALL), async (_req, res) => ok(res, await getSiteSettings()));
adminSettingsRouter.put('/site', authorize(...ROLES.SUPER), validate({ body: siteSettingsSchema }), async (req, res) => {
  const data = await updateSingleton(prisma.websiteSetting, req.body, SITE_DEFAULTS);
  void logActivity(req, 'UPDATE', 'Website Settings');
  revalidateFrontend(['settings']);
  ok(res, data, 'Website settings saved');
});

adminSettingsRouter.get('/contact', authorize(...ROLES.ALL), async (_req, res) => ok(res, await getContactSettings()));
adminSettingsRouter.put('/contact', authorize(...ROLES.ADMIN), validate({ body: contactSettingsSchema }), async (req, res) => {
  const data = await updateSingleton(prisma.contactSetting, { ...req.body, whatsapp: req.body.whatsapp || null }, CONTACT_DEFAULTS);
  void logActivity(req, 'UPDATE', 'Contact Settings');
  revalidateFrontend(['contact']);
  ok(res, data, 'Contact settings saved');
});

/** Mounted at /admin/seo */
export const adminSeoRouter = Router();
const pageKeyParam = z.object({ pageKey: z.enum(SEO_PAGE_KEYS) });

adminSeoRouter.get('/', authorize(...ROLES.ADMIN), async (_req, res) => {
  const rows = await prisma.seoSetting.findMany();
  const byKey = Object.fromEntries(rows.map((r) => [r.pageKey, r]));
  ok(res, SEO_PAGE_KEYS.map((k) => byKey[k] ?? { pageKey: k, metaTitle: null, metaDescription: null, keywords: null, ogImage: null }));
});
adminSeoRouter.put('/:pageKey', authorize(...ROLES.ADMIN), validate({ params: pageKeyParam, body: seoSchema }), async (req, res) => {
  const pageKey = req.params.pageKey as string;
  const data = await prisma.seoSetting.upsert({ where: { pageKey }, create: { pageKey, ...req.body }, update: req.body });
  void logActivity(req, 'UPDATE', 'SEO', pageKey);
  revalidateFrontend(['seo']);
  ok(res, data, 'SEO settings saved');
});
