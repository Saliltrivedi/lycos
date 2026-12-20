import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authorize, ROLES } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/ApiError';
import { logActivity } from '../../utils/activity';
import { buildMeta, listQuerySchema, paginate } from '../../utils/pagination';
import { created, ok } from '../../utils/response';
import { hashPassword, publicUserSelect } from '../auth/auth.service';
import { passwordPolicy } from '../auth/auth.validation';

const idParam = z.object({ id: z.string().uuid() });
const role = z.enum(['SUPER_ADMIN', 'ADMIN', 'EDITOR']);
const base = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  role,
  avatar: z.string().trim().max(1000).nullish(),
  isActive: z.boolean().default(true),
});

export const adminUsersRouter = Router();
adminUsersRouter.use(authorize(...ROLES.SUPER));

adminUsersRouter.get('/', validate({ query: listQuerySchema.extend({ role: role.optional() }) }), async (req, res) => {
  const { page, limit, q, role: r } = req.validatedQuery;
  const where: any = {};
  if (q) where.OR = [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }];
  if (r) where.role = r;
  const [items, total] = await Promise.all([
    prisma.adminUser.findMany({ where, select: { ...publicUserSelect, lockedUntil: true }, orderBy: { createdAt: 'asc' }, ...paginate(page, limit) }),
    prisma.adminUser.count({ where }),
  ]);
  ok(res, items, 'OK', buildMeta(page, limit, total));
});

adminUsersRouter.get('/:id', validate({ params: idParam }), async (req, res) => {
  const u = await prisma.adminUser.findUnique({ where: { id: req.params.id as string }, select: publicUserSelect });
  if (!u) throw ApiError.notFound('User not found');
  ok(res, u);
});

adminUsersRouter.post('/', validate({ body: base.extend({ password: passwordPolicy }) }), async (req, res) => {
  const { password, ...rest } = req.body;
  const u = await prisma.adminUser.create({ data: { ...rest, passwordHash: await hashPassword(password) }, select: publicUserSelect });
  void logActivity(req, 'CREATE', 'Admin User', u.id, { email: u.email, role: u.role });
  created(res, u, 'Admin user created');
});

const guardSelf = (req: any, body: any) => {
  if (req.params.id === req.user.id && (body.isActive === false || (body.role && body.role !== 'SUPER_ADMIN'))) {
    throw ApiError.badRequest('You cannot deactivate or demote your own account');
  }
};

adminUsersRouter.put('/:id', validate({ params: idParam, body: base.partial().extend({ password: passwordPolicy.optional().or(z.literal('')) }) }), async (req, res) => {
  guardSelf(req, req.body);
  const { password, ...rest } = req.body;
  const data: any = { ...rest };
  if (password) data.passwordHash = await hashPassword(password);
  if (rest.isActive === true) Object.assign(data, { lockedUntil: null, failedLoginAttempts: 0 });
  const u = await prisma.adminUser.update({ where: { id: req.params.id as string }, data, select: publicUserSelect });
  if (rest.isActive === false || password) await prisma.refreshToken.updateMany({ where: { adminUserId: u.id, revokedAt: null }, data: { revokedAt: new Date() } });
  void logActivity(req, 'UPDATE', 'Admin User', u.id, { fields: Object.keys(req.body).filter((k) => k !== 'password') });
  ok(res, u, 'Admin user updated');
});

adminUsersRouter.patch('/:id/status', validate({ params: idParam, body: z.object({ isActive: z.boolean() }) }), async (req, res) => {
  guardSelf(req, req.body);
  const u = await prisma.adminUser.update({
    where: { id: req.params.id as string },
    data: { isActive: req.body.isActive, ...(req.body.isActive ? { lockedUntil: null, failedLoginAttempts: 0 } : {}) },
    select: publicUserSelect,
  });
  if (!u.isActive) await prisma.refreshToken.updateMany({ where: { adminUserId: u.id, revokedAt: null }, data: { revokedAt: new Date() } });
  void logActivity(req, 'STATUS', 'Admin User', u.id, { isActive: u.isActive });
  ok(res, u, 'Status updated');
});

adminUsersRouter.delete('/:id', validate({ params: idParam }), async (req, res) => {
  if (req.params.id === req.user!.id) throw ApiError.badRequest('You cannot delete your own account');
  const target = await prisma.adminUser.findUnique({ where: { id: req.params.id as string } });
  if (!target) throw ApiError.notFound('User not found');
  if (target.role === 'SUPER_ADMIN' && (await prisma.adminUser.count({ where: { role: 'SUPER_ADMIN' } })) <= 1) {
    throw ApiError.badRequest('At least one Super Admin must remain');
  }
  await prisma.adminUser.delete({ where: { id: target.id } });
  void logActivity(req, 'DELETE', 'Admin User', target.id, { email: target.email });
  ok(res, null, 'Admin user deleted');
});
