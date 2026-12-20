import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authorize, ROLES } from '../../middlewares/auth';
import { mediaUpload } from '../../middlewares/upload';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/ApiError';
import { logActivity } from '../../utils/activity';
import { buildMeta, listQuerySchema, paginate } from '../../utils/pagination';
import { created, ok } from '../../utils/response';
import { deleteMedia, storeUpload } from './media.service';

/** POST /admin/uploads: single or multiple files under the "files" (or "file") field. */
export const uploadRouter = Router();
uploadRouter.post(
  '/',
  authorize(...ROLES.ALL),
  mediaUpload.fields([
    { name: 'files', maxCount: 20 },
    { name: 'file', maxCount: 1 },
  ]),
  async (req, res) => {
    const grouped = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
    const files = [...(grouped.files ?? []), ...(grouped.file ?? [])];
    if (files.length === 0) throw ApiError.badRequest('No file uploaded');
    const folder = typeof req.body?.folder === 'string' ? req.body.folder : 'general';
    const results = [];
    for (const f of files) results.push(await storeUpload(f, req.user?.id, folder));
    void logActivity(req, 'UPLOAD', 'Media', null, { count: results.length });
    created(res, results, `${results.length} file(s) uploaded`);
  },
);

export const mediaRouter = Router();
mediaRouter.get(
  '/',
  authorize(...ROLES.ALL),
  validate({ query: listQuerySchema.extend({ type: z.enum(['image', 'video']).optional() }) }),
  async (req, res) => {
    const { page, limit, q, type } = req.validatedQuery;
    const where: any = {};
    if (q) where.OR = [{ originalName: { contains: q, mode: 'insensitive' } }, { alt: { contains: q, mode: 'insensitive' } }];
    if (type) where.mimeType = { startsWith: `${type}/` };
    const [items, total] = await Promise.all([
      prisma.media.findMany({ where, orderBy: { createdAt: 'desc' }, ...paginate(page, limit), include: { uploadedBy: { select: { name: true } } } }),
      prisma.media.count({ where }),
    ]);
    ok(res, items, 'OK', buildMeta(page, limit, total));
  },
);
mediaRouter.put(
  '/:id',
  authorize(...ROLES.ALL),
  validate({ params: z.object({ id: z.string().uuid() }), body: z.object({ alt: z.string().trim().max(255).nullable() }) }),
  async (req, res) => {
    const item = await prisma.media.update({ where: { id: req.params.id as string }, data: { alt: req.body.alt } });
    ok(res, item, 'File updated');
  },
);
mediaRouter.delete('/:id', authorize(...ROLES.ADMIN), validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const media = await deleteMedia(req.params.id as string);
  void logActivity(req, 'DELETE', 'Media', media.id, { filename: media.originalName });
  ok(res, null, 'File deleted');
});
