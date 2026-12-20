import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authorize, ROLES } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/ApiError';
import { logActivity } from '../../utils/activity';
import { buildMeta, listQuerySchema, paginate } from '../../utils/pagination';
import { revalidateFrontend } from '../../utils/revalidate';
import { created, ok } from '../../utils/response';
import { createCrudRouter } from '../crud/crudFactory';
import { courseDetailInclude, saveCourse } from './courses.service';
import { categorySchema, courseSchema } from './courses.validation';

const TAGS = ['courses'];
const idParam = z.object({ id: z.string().uuid() });
const updateSchema = (courseSchema as any)._def.schema.partial();

export const courseCategoryAdminRouter = createCrudRouter({
  model: 'courseCategory',
  entity: 'Course Category',
  schema: categorySchema,
  searchFields: ['name'],
  filters: { isActive: 'boolean' },
  sortable: ['name', 'sortOrder', 'createdAt'],
  ordered: true,
  slugFrom: 'name',
  include: { _count: { select: { courses: true } } },
  tags: TAGS,
  roles: { read: ROLES.ALL, write: ROLES.ALL, remove: ROLES.ADMIN },
});

export const courseAdminRouter = Router();
const after = (req: any, action: string, id?: string | null, details?: any) => {
  void logActivity(req, action, 'Course', id, details);
  revalidateFrontend(TAGS);
};

courseAdminRouter.get(
  '/',
  authorize(...ROLES.ALL),
  validate({
    query: listQuerySchema.extend({
      categoryId: z.string().uuid().optional(),
      status: z.enum(['DRAFT', 'PUBLISHED', 'INACTIVE']).optional(),
      isFeatured: z.enum(['true', 'false']).optional(),
    }),
  }),
  async (req, res) => {
    const { page, limit, q, sort, order, categoryId, status, isFeatured } = req.validatedQuery;
    const where: any = {};
    if (q) where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { slug: { contains: q, mode: 'insensitive' } }];
    if (categoryId) where.categoryId = categoryId;
    if (status) where.status = status;
    if (isFeatured) where.isFeatured = isFeatured === 'true';
    const sortable = ['title', 'fees', 'createdAt', 'sortOrder', 'status'];
    const orderBy = sort && sortable.includes(sort) ? [{ [sort]: order ?? 'asc' }] : [{ sortOrder: 'asc' }, { createdAt: 'desc' }];
    const [items, total] = await Promise.all([
      prisma.course.findMany({ where, orderBy: orderBy as any, include: { category: { select: { id: true, name: true } } }, ...paginate(page, limit) }),
      prisma.course.count({ where }),
    ]);
    ok(res, items, 'OK', buildMeta(page, limit, total));
  },
);

courseAdminRouter.patch('/reorder', authorize(...ROLES.ALL), validate({ body: z.object({ ids: z.array(z.string().uuid()).min(1) }) }), async (req, res) => {
  await prisma.$transaction(req.body.ids.map((id: string, i: number) => prisma.course.update({ where: { id }, data: { sortOrder: i } })));
  after(req, 'REORDER');
  ok(res, null, 'Order updated');
});

courseAdminRouter.post('/bulk-delete', authorize(...ROLES.ADMIN), validate({ body: z.object({ ids: z.array(z.string().uuid()).min(1) }) }), async (req, res) => {
  const r = await prisma.course.deleteMany({ where: { id: { in: req.body.ids } } });
  after(req, 'BULK_DELETE', null, { ids: req.body.ids });
  ok(res, { count: r.count }, `${r.count} course(s) deleted`);
});

courseAdminRouter.get('/:id', authorize(...ROLES.ALL), validate({ params: idParam }), async (req, res) => {
  const course = await prisma.course.findUnique({ where: { id: req.params.id as string }, include: courseDetailInclude });
  if (!course) throw ApiError.notFound('Course not found');
  ok(res, course);
});

courseAdminRouter.post('/', authorize(...ROLES.ALL), validate({ body: courseSchema }), async (req, res) => {
  const course = await saveCourse(req.body);
  after(req, 'CREATE', course.id, { title: course.title });
  created(res, course, 'Course created successfully');
});

courseAdminRouter.put('/:id', authorize(...ROLES.ALL), validate({ params: idParam, body: updateSchema }), async (req, res) => {
  const course = await saveCourse(req.body, req.params.id as string);
  after(req, 'UPDATE', course.id, { title: course.title });
  ok(res, course, 'Course updated successfully');
});

courseAdminRouter.patch(
  '/:id/status',
  authorize(...ROLES.ALL),
  validate({
    params: idParam,
    body: z.object({ status: z.enum(['DRAFT', 'PUBLISHED', 'INACTIVE']).optional(), isFeatured: z.boolean().optional() }),
  }),
  async (req, res) => {
    const course = await prisma.course.update({ where: { id: req.params.id as string }, data: req.body });
    after(req, 'STATUS', course.id, req.body);
    ok(res, course, 'Status updated');
  },
);

courseAdminRouter.delete('/:id', authorize(...ROLES.ADMIN), validate({ params: idParam }), async (req, res) => {
  await prisma.course.delete({ where: { id: req.params.id as string } });
  after(req, 'DELETE', req.params.id as string);
  ok(res, null, 'Course deleted successfully');
});
