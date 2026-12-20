import { Router } from 'express';
import { prisma } from '../../config/prisma';
import { authorize, ROLES } from '../../middlewares/auth';
import { ok } from '../../utils/response';

export const dashboardRouter = Router();
dashboardRouter.use(authorize(...ROLES.ALL));

dashboardRouter.get('/stats', async (req, res) => {
  const since = new Date(Date.now() - 30 * 86400_000);
  const canSeeEnquiries = req.user!.role !== 'EDITOR';
  const [totalCourses, activeCourses, certificates, newEnquiries, enquiries30d, galleryItems, testimonials, verifications30d, recentEnquiries] =
    await Promise.all([
      prisma.course.count(),
      prisma.course.count({ where: { status: 'PUBLISHED' } }),
      prisma.certificate.count(),
      prisma.enquiry.count({ where: { status: 'NEW' } }),
      prisma.enquiry.count({ where: { createdAt: { gte: since } } }),
      prisma.galleryItem.count(),
      prisma.testimonial.count(),
      prisma.certificateVerificationLog.count({ where: { createdAt: { gte: since } } }),
      canSeeEnquiries
        ? prisma.enquiry.findMany({ take: 6, orderBy: { createdAt: 'desc' }, include: { course: { select: { title: true } } } })
        : Promise.resolve([]),
    ]);
  const recentActivity = await prisma.activityLog.findMany({
    take: 8,
    orderBy: { createdAt: 'desc' },
    include: { adminUser: { select: { name: true } } },
  });
  ok(res, {
    totalCourses,
    activeCourses,
    certificates,
    newEnquiries: canSeeEnquiries ? newEnquiries : null,
    enquiries30d: canSeeEnquiries ? enquiries30d : null,
    galleryItems,
    testimonials,
    verifications30d,
    recentEnquiries,
    recentActivity,
  });
});

dashboardRouter.get('/charts', async (_req, res) => {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  start.setMonth(start.getMonth() - 11);

  const [enquiries, byCourse, byStatus, courses] = await Promise.all([
    prisma.enquiry.findMany({ where: { createdAt: { gte: start } }, select: { createdAt: true, status: true } }),
    prisma.enquiry.groupBy({ by: ['courseId'], _count: { _all: true } }),
    prisma.enquiry.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.course.findMany({ select: { id: true, title: true } }),
  ]);

  const months: { key: string; label: string; enquiries: number; converted: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(start);
    d.setMonth(start.getMonth() + i);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleString('en-IN', { month: 'short', year: '2-digit' }),
      enquiries: 0,
      converted: 0,
    });
  }
  for (const e of enquiries) {
    const m = months.find((x) => x.key === `${e.createdAt.getFullYear()}-${e.createdAt.getMonth()}`);
    if (m) {
      m.enquiries++;
      if (e.status === 'CONVERTED') m.converted++;
    }
  }
  const titles = Object.fromEntries(courses.map((c) => [c.id, c.title]));
  ok(res, {
    enquiriesPerMonth: months.map(({ key: _k, ...m }) => m),
    enquiriesByCourse: byCourse
      .map((b) => ({ course: b.courseId ? (titles[b.courseId] ?? 'Deleted course') : 'General', count: b._count._all }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    enquiriesByStatus: byStatus.map((s) => ({ status: s.status, count: s._count._all })),
  });
});
