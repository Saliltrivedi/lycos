import { Router } from 'express';
import { stringify } from 'csv-stringify/sync';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authorize, ROLES } from '../../middlewares/auth';
import { verifyLimiter } from '../../middlewares/rateLimit';
import { sheetUpload } from '../../middlewares/upload';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/ApiError';
import { logActivity } from '../../utils/activity';
import { buildMeta, listQuerySchema, paginate } from '../../utils/pagination';
import { created, ok } from '../../utils/response';
import { zf } from '../crud/crudFactory';
import { getSiteSettings } from '../settings/settings.service';
import * as svc from './certificates.service';

const idParam = z.object({ id: z.string().uuid() });
const status = z.enum(['ACTIVE', 'INACTIVE', 'REVOKED']);

const certificateSchema = z.object({
  studentName: zf.reqStr('Student name', 150),
  fatherName: zf.optStr(150),
  courseId: z.string().uuid().nullish().or(z.literal('').transform(() => null)),
  courseName: zf.optStr(200),
  enrollmentNumber: zf.optStr(60),
  certificateNumber: zf.optStr(60),
  issueDate: z.coerce.date({ errorMap: () => ({ message: 'Issue date is required' }) }),
  grade: zf.optStr(20),
  status: status.default('ACTIVE'),
});

const listQuery = listQuerySchema.extend({ status: status.optional(), courseId: z.string().uuid().optional() });

function buildWhere(q?: string, st?: string, courseId?: string) {
  const where: any = {};
  if (q)
    where.OR = ['studentName', 'certificateNumber', 'verificationCode', 'enrollmentNumber'].map((f) => ({
      [f]: { contains: q, mode: 'insensitive' },
    }));
  if (st) where.status = st;
  if (courseId) where.courseId = courseId;
  return where;
}

export const certificateAdminRouter = Router();

certificateAdminRouter.get('/', authorize(...ROLES.ALL), validate({ query: listQuery }), async (req, res) => {
  const { page, limit, q, sort, order, status: st, courseId } = req.validatedQuery;
  const where = buildWhere(q, st, courseId);
  const sortable = ['studentName', 'issueDate', 'certificateNumber', 'createdAt'];
  const orderBy = sort && sortable.includes(sort) ? { [sort]: order ?? 'asc' } : { createdAt: 'desc' as const };
  const [items, total] = await Promise.all([
    prisma.certificate.findMany({ where, orderBy, ...paginate(page, limit), include: { course: { select: { id: true, title: true } } } }),
    prisma.certificate.count({ where }),
  ]);
  ok(res, items, 'OK', buildMeta(page, limit, total));
});

certificateAdminRouter.get('/export', authorize(...ROLES.ADMIN), validate({ query: listQuery.partial() }), async (req, res) => {
  const { q, status: st, courseId } = req.validatedQuery;
  const rows = await prisma.certificate.findMany({ where: buildWhere(q, st, courseId), orderBy: { issueDate: 'desc' } });
  const csv = stringify(
    rows.map((r) => ({
      studentName: r.studentName,
      fatherName: r.fatherName ?? '',
      course: r.courseNameSnapshot,
      enrollmentNumber: r.enrollmentNumber ?? '',
      certificateNumber: r.certificateNumber,
      verificationCode: r.verificationCode,
      issueDate: r.issueDate.toISOString().slice(0, 10),
      grade: r.grade ?? '',
      status: r.status,
      verifyUrl: svc.verifyUrl(r.verificationCode),
    })),
    { header: true },
  );
  void logActivity(req, 'EXPORT', 'Certificate', null, { count: rows.length });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="certificates-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send('\uFEFF' + csv);
});

certificateAdminRouter.get('/import-template', authorize(...ROLES.ALL), (_req, res) => {
  const csv = stringify(
    [
      { studentName: 'Rahul Sharma', fatherName: 'Suresh Sharma', course: 'ADCA', enrollmentNumber: 'LCE-2025-101', certificateNumber: '', issueDate: '2025-06-30', grade: 'A+', status: 'ACTIVE' },
    ],
    { header: true },
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="certificate-import-template.csv"');
  res.send(csv);
});

certificateAdminRouter.post('/import', authorize(...ROLES.ADMIN), sheetUpload.single('file'), async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Please choose a CSV or XLSX file');
  const result = await svc.importCertificates(req.file);
  void logActivity(req, 'IMPORT', 'Certificate', null, { created: result.created, failed: result.failed });
  ok(res, result, `Imported ${result.created} of ${result.total} certificate(s)`);
});

certificateAdminRouter.post('/bulk-delete', authorize(...ROLES.ADMIN), validate({ body: z.object({ ids: z.array(z.string().uuid()).min(1) }) }), async (req, res) => {
  const r = await prisma.certificate.deleteMany({ where: { id: { in: req.body.ids } } });
  void logActivity(req, 'BULK_DELETE', 'Certificate', null, { ids: req.body.ids });
  ok(res, { count: r.count }, `${r.count} certificate(s) deleted`);
});

certificateAdminRouter.get('/:id', authorize(...ROLES.ALL), validate({ params: idParam }), async (req, res) => {
  const cert = await prisma.certificate.findUnique({ where: { id: req.params.id as string }, include: { course: { select: { id: true, title: true } } } });
  if (!cert) throw ApiError.notFound('Certificate not found');
  ok(res, cert);
});

certificateAdminRouter.get('/:id/qr', authorize(...ROLES.ALL), validate({ params: idParam }), async (req, res) => {
  const cert = await prisma.certificate.findUnique({ where: { id: req.params.id as string } });
  if (!cert) throw ApiError.notFound('Certificate not found');
  ok(res, { ...(await svc.qrDataUrl(cert.verificationCode)), verificationCode: cert.verificationCode, certificateNumber: cert.certificateNumber });
});

certificateAdminRouter.post('/', authorize(...ROLES.ALL), validate({ body: certificateSchema }), async (req, res) => {
  const { courseName, ...body } = req.body;
  const cert = await prisma.certificate.create({
    data: {
      ...body,
      courseNameSnapshot: await svc.resolveCourseName(body.courseId, courseName),
      certificateNumber: body.certificateNumber || (await svc.nextCertificateNumber(body.issueDate)),
      verificationCode: await svc.uniqueVerificationCode(),
    },
  });
  void logActivity(req, 'CREATE', 'Certificate', cert.id, { certificateNumber: cert.certificateNumber });
  created(res, cert, 'Certificate created successfully');
});

certificateAdminRouter.put('/:id', authorize(...ROLES.ALL), validate({ params: idParam, body: certificateSchema.partial() }), async (req, res) => {
  const id = req.params.id as string;
  const existing = await prisma.certificate.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Certificate not found');
  const { courseName, ...body } = req.body;
  const data: any = { ...body };
  if ('courseId' in body || courseName) data.courseNameSnapshot = await svc.resolveCourseName(body.courseId ?? null, courseName ?? existing.courseNameSnapshot);
  if ('certificateNumber' in body && !body.certificateNumber) delete data.certificateNumber;
  const cert = await prisma.certificate.update({ where: { id }, data });
  void logActivity(req, 'UPDATE', 'Certificate', id, { fields: Object.keys(req.body) });
  ok(res, cert, 'Certificate updated successfully');
});

certificateAdminRouter.post('/:id/regenerate-code', authorize(...ROLES.ADMIN), validate({ params: idParam }), async (req, res) => {
  const cert = await prisma.certificate.update({ where: { id: req.params.id as string }, data: { verificationCode: await svc.uniqueVerificationCode() } });
  void logActivity(req, 'UPDATE', 'Certificate', cert.id, { regeneratedCode: true });
  ok(res, cert, 'New verification code generated. Old QR codes will no longer verify.');
});

certificateAdminRouter.patch('/:id/status', authorize(...ROLES.ALL), validate({ params: idParam, body: z.object({ status }) }), async (req, res) => {
  const cert = await prisma.certificate.update({ where: { id: req.params.id as string }, data: { status: req.body.status } });
  void logActivity(req, 'STATUS', 'Certificate', cert.id, { status: cert.status });
  ok(res, cert, 'Status updated');
});

certificateAdminRouter.delete('/:id', authorize(...ROLES.ADMIN), validate({ params: idParam }), async (req, res) => {
  await prisma.certificate.delete({ where: { id: req.params.id as string } });
  void logActivity(req, 'DELETE', 'Certificate', req.params.id as string);
  ok(res, null, 'Certificate deleted successfully');
});

// ---------- Public verification ----------
export const certificatePublicRouter = Router();

certificatePublicRouter.get(
  '/verify/:code',
  verifyLimiter,
  validate({ params: z.object({ code: z.string().trim().min(4).max(60) }) }),
  async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const code = (req.params.code as string).trim().toUpperCase();
    const cert = await prisma.certificate.findFirst({
      where: { OR: [{ verificationCode: code }, { certificateNumber: { equals: code, mode: 'insensitive' } }] },
    });
    const result = !cert ? 'INVALID' : cert.status === 'ACTIVE' ? 'VALID' : 'INACTIVE';
    await prisma.certificateVerificationLog.create({
      data: { certificateId: cert?.id, codeTried: code.slice(0, 60), ip: req.ip, userAgent: req.get('user-agent')?.slice(0, 255), result },
    });
    if (result !== 'VALID' || !cert) {
      return res.status(404).json({
        success: false,
        message: 'We could not verify this certificate. Please check the code and try again, or contact the institute.',
      });
    }
    const site = await getSiteSettings();
    ok(res, {
      studentName: cert.studentName,
      fatherName: cert.fatherName,
      courseName: cert.courseNameSnapshot,
      certificateNumber: cert.certificateNumber,
      enrollmentNumber: cert.enrollmentNumber,
      verificationCode: cert.verificationCode,
      issueDate: cert.issueDate,
      grade: cert.grade,
      status: cert.status,
      instituteName: site.instituteName,
      verifiedAt: new Date(),
    }, 'Certificate verified');
  },
);
