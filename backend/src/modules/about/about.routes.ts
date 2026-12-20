import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authorize, ROLES } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { logActivity } from '../../utils/activity';
import { revalidateFrontend } from '../../utils/revalidate';
import { ok } from '../../utils/response';
import { cleanHtml } from '../../utils/sanitize';
import { getSingleton, updateSingleton } from '../../utils/singleton';
import { zf } from '../crud/crudFactory';

const html = () => z.string().max(100_000).nullish();
export const aboutSchema = z.object({
  introTitle: zf.optStr(200),
  introContent: html(),
  introImage: zf.url(),
  historyTitle: zf.optStr(200),
  historyContent: html(),
  historyImage: zf.url(),
  mission: zf.optStr(2000),
  vision: zf.optStr(2000),
  directorName: zf.optStr(100),
  directorDesignation: zf.optStr(100),
  directorPhoto: zf.url(),
  directorMessage: html(),
});

export const getAbout = () => getSingleton<any>(prisma.aboutContent, {});

export const aboutAdminRouter = Router();
aboutAdminRouter.get('/', authorize(...ROLES.ADMIN), async (_req, res) => ok(res, await getAbout()));
aboutAdminRouter.put('/', authorize(...ROLES.ADMIN), validate({ body: aboutSchema }), async (req, res) => {
  const data = { ...req.body };
  for (const f of ['introContent', 'historyContent', 'directorMessage']) data[f] = cleanHtml(data[f]);
  const about = await updateSingleton(prisma.aboutContent, data, {});
  void logActivity(req, 'UPDATE', 'About Us');
  revalidateFrontend(['about', 'home']);
  ok(res, about, 'About page saved');
});
