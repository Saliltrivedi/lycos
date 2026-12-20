import { Router } from 'express';
import { stringify } from 'csv-stringify/sync';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { authorize, ROLES } from '../../middlewares/auth';
import { enquiryLimiter } from '../../middlewares/rateLimit';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/ApiError';
import { logActivity } from '../../utils/activity';
import { escapeHtml, sendMail } from '../../utils/mailer';
import { buildMeta, listQuerySchema, paginate } from '../../utils/pagination';
import { created, ok } from '../../utils/response';
import { plainText } from '../../utils/sanitize';
import { getContactSettings } from '../settings/settings.service';

const STATUS = z.enum(['NEW', 'CONTACTED', 'FOLLOW_UP', 'CONVERTED', 'CLOSED']);
const idParam = z.object({ id: z.string().uuid() });

export const publicEnquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{10,15}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Enter a valid email').max(150).optional().or(z.literal('')),
  courseId: z.string().uuid().optional().or(z.literal('')),
  message: z.string().trim().max(2000).optional(),
  sourcePage: z.string().trim().max(200).optional(),
  /** Honeypot: real users never fill this hidden field. */
  website: z.string().optional(),
});

export const enquiryPublicRouter = Router();
enquiryPublicRouter.post('/', enquiryLimiter, validate({ body: publicEnquirySchema }), async (req, res) => {
  const { website, ...body } = req.body;
  // Bots fill the hidden field: pretend success, store nothing.
  if (website) return created(res, null, 'Thank you! We will contact you shortly.');

  const courseId = body.courseId || null;
  if (courseId && !(await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } }))) {
    throw ApiError.unprocessable('Validation failed', [{ field: 'courseId', message: 'Selected course was not found' }]);
  }
  const enquiry = await prisma.enquiry.create({
    data: {
      name: plainText(body.name),
      phone: body.phone,
      email: body.email || null,
      courseId,
      message: body.message ? plainText(body.message) : null,
      sourcePage: body.sourcePage,
      ip: req.ip,
    },
    include: { course: { select: { title: true } } },
  });

  void (async () => {
    const contact = await getContactSettings();
    const to = env.ADMIN_NOTIFY_EMAIL || contact.emails?.[0];
    if (!to) return;
    const row = (k: string, v?: string | null) => `<tr><td style="padding:4px 12px 4px 0"><b>${k}</b></td><td>${escapeHtml(v || '-')}</td></tr>`;
    await sendMail(
      to,
      `New enquiry from ${enquiry.name}`,
      `<h2>New website enquiry</h2><table>${row('Name', enquiry.name)}${row('Phone', enquiry.phone)}${row('Email', enquiry.email)}${row('Course', enquiry.course?.title)}${row('Message', enquiry.message)}${row('Page', enquiry.sourcePage)}</table>`,
    );
  })();

  created(res, { id: enquiry.id }, 'Thank you! Our counsellor will contact you shortly.');
});

// ---------- Admin ----------
const listQuery = listQuerySchema.extend({
  status: STATUS.optional(),
  courseId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

function buildWhere(qs: any) {
  const where: any = {};
  if (qs.q) where.OR = ['name', 'phone', 'email', 'message'].map((f) => ({ [f]: { contains: qs.q, mode: 'insensitive' } }));
  if (qs.status) where.status = qs.status;
  if (qs.courseId) where.courseId = qs.courseId;
  if (qs.from || qs.to) {
    where.createdAt = {};
    if (qs.from) where.createdAt.gte = qs.from;
    if (qs.to) where.createdAt.lte = new Date(new Date(qs.to).setHours(23, 59, 59, 999));
  }
  return where;
}

export const enquiryAdminRouter = Router();
enquiryAdminRouter.use(authorize(...ROLES.ADMIN));

enquiryAdminRouter.get('/', validate({ query: listQuery }), async (req, res) => {
  const qs = req.validatedQuery;
  const where = buildWhere(qs);
  const orderBy = qs.sort && ['name', 'createdAt', 'status'].includes(qs.sort) ? { [qs.sort]: qs.order ?? 'asc' } : { createdAt: 'desc' as const };
  const [items, total, counts] = await Promise.all([
    prisma.enquiry.findMany({ where, orderBy, ...paginate(qs.page, qs.limit), include: { course: { select: { id: true, title: true } } } }),
    prisma.enquiry.count({ where }),
    prisma.enquiry.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);
  res.json({
    success: true,
    message: 'OK',
    data: items,
    meta: buildMeta(qs.page, qs.limit, total),
    statusCounts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
  });
});

enquiryAdminRouter.get('/export', validate({ query: listQuery.partial() }), async (req, res) => {
  const rows = await prisma.enquiry.findMany({ where: buildWhere(req.validatedQuery), orderBy: { createdAt: 'desc' }, include: { course: { select: { title: true } } } });
  const csv = stringify(
    rows.map((r) => ({
      date: r.createdAt.toISOString(),
      name: r.name,
      phone: r.phone,
      email: r.email ?? '',
      course: r.course?.title ?? '',
      message: r.message ?? '',
      status: r.status,
      notes: r.notes ?? '',
      sourcePage: r.sourcePage ?? '',
    })),
    { header: true },
  );
  void logActivity(req, 'EXPORT', 'Enquiry', null, { count: rows.length });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send('\uFEFF' + csv);
});

enquiryAdminRouter.post('/bulk-delete', validate({ body: z.object({ ids: z.array(z.string().uuid()).min(1) }) }), async (req, res) => {
  const r = await prisma.enquiry.deleteMany({ where: { id: { in: req.body.ids } } });
  void logActivity(req, 'BULK_DELETE', 'Enquiry', null, { ids: req.body.ids });
  ok(res, { count: r.count }, `${r.count} enquiry(ies) deleted`);
});

enquiryAdminRouter.get('/:id', validate({ params: idParam }), async (req, res) => {
  const e = await prisma.enquiry.findUnique({ where: { id: req.params.id as string }, include: { course: { select: { id: true, title: true, slug: true } } } });
  if (!e) throw ApiError.notFound('Enquiry not found');
  ok(res, e);
});

const updateSchema = z.object({ status: STATUS.optional(), notes: z.string().trim().max(5000).nullable().optional() });
const update = async (req: any, res: any) => {
  const e = await prisma.enquiry.update({ where: { id: req.params.id }, data: req.body, include: { course: { select: { id: true, title: true } } } });
  void logActivity(req, 'UPDATE', 'Enquiry', e.id, req.body.status ? { status: req.body.status } : { notes: true });
  ok(res, e, 'Enquiry updated');
};
enquiryAdminRouter.put('/:id', validate({ params: idParam, body: updateSchema }), update);
enquiryAdminRouter.patch('/:id/status', validate({ params: idParam, body: z.object({ status: STATUS }) }), update);

enquiryAdminRouter.delete('/:id', validate({ params: idParam }), async (req, res) => {
  await prisma.enquiry.delete({ where: { id: req.params.id as string } });
  void logActivity(req, 'DELETE', 'Enquiry', req.params.id as string);
  ok(res, null, 'Enquiry deleted');
});
