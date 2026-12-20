import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authorize, ROLES } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { buildMeta, listQuerySchema, paginate } from '../../utils/pagination';


export const activityRouter = Router();
activityRouter.get(
  '/',
  authorize(...ROLES.ADMIN),
  validate({ query: listQuerySchema.extend({ entity: z.string().max(60).optional(), action: z.string().max(30).optional(), adminUserId: z.string().uuid().optional() }) }),
  async (req, res) => {
    const { page, limit, q, entity, action, adminUserId } = req.validatedQuery;
    const where: any = {};
    if (entity) where.entity = entity;
    if (action) where.action = action;
    if (adminUserId) where.adminUserId = adminUserId;
    if (q) where.OR = [{ entity: { contains: q, mode: 'insensitive' } }, { adminUser: { name: { contains: q, mode: 'insensitive' } } }];
    const [items, total, entities] = await Promise.all([
      prisma.activityLog.findMany({ where, orderBy: { createdAt: 'desc' }, ...paginate(page, limit), include: { adminUser: { select: { id: true, name: true, email: true } } } }),
      prisma.activityLog.count({ where }),
      prisma.activityLog.findMany({ distinct: ['entity'], select: { entity: true }, orderBy: { entity: 'asc' } }),
    ]);
    res.json({ success: true, message: 'OK', data: items, meta: buildMeta(page, limit, total), entities: entities.map((e) => e.entity) });
  },
);
