import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/ApiError';
import { buildMeta, paginate } from '../../utils/pagination';
import { ok, publicCache } from '../../utils/response';
import { getAbout } from '../about/about.routes';
import { courseCardSelect, courseDetailInclude } from '../courses/courses.service';
import { publicCourseQuery } from '../courses/courses.validation';
import { getContactSettings, getSiteSettings, SEO_PAGE_KEYS } from '../settings/settings.service';

/** Public, unauthenticated, read-only endpoints. Only active / published content is returned. */
const router = Router();
router.use((req, res, next) => {
  if (req.method === 'GET') publicCache(res, 60);
  next();
});

const activeOrdered = { where: { isActive: true }, orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'desc' as const }] };
const liveAnnouncementWhere = () => {
  const now = new Date();
  return { status: 'PUBLISHED' as const, publishDate: { lte: now }, OR: [{ expiryDate: null }, { expiryDate: { gt: now } }] };
};

router.get('/settings/site', async (_req, res) => {
  const site = await getSiteSettings();
  const ticker = site.announcementBar
    ? await prisma.announcement.findMany({
        where: { ...liveAnnouncementWhere(), showInTicker: true },
        select: { id: true, title: true, slug: true },
        orderBy: [{ isPinned: 'desc' }, { publishDate: 'desc' }],
        take: 5,
      })
    : [];
  ok(res, { ...site, ticker });
});

router.get('/settings/contact', async (_req, res) => ok(res, await getContactSettings()));

router.get('/seo/:pageKey', validate({ params: z.object({ pageKey: z.enum(SEO_PAGE_KEYS) }) }), async (req, res) => {
  const [page, global] = await Promise.all([
    prisma.seoSetting.findUnique({ where: { pageKey: req.params.pageKey as string } }),
    prisma.seoSetting.findUnique({ where: { pageKey: 'global' } }),
  ]);
  ok(res, {
    pageKey: req.params.pageKey,
    metaTitle: page?.metaTitle || global?.metaTitle || null,
    metaDescription: page?.metaDescription || global?.metaDescription || null,
    keywords: page?.keywords || global?.keywords || null,
    ogImage: page?.ogImage || global?.ogImage || null,
  });
});

router.get('/banners', async (_req, res) => ok(res, await prisma.banner.findMany(activeOrdered)));

router.get('/home', async (_req, res) => {
  const sections = await prisma.homeSection.findMany({ where: { isEnabled: true }, orderBy: { sortOrder: 'asc' } });
  const keys = new Set(sections.map((s) => s.key));
  const content = (key: string) => (sections.find((s) => s.key === key)?.content ?? {}) as Record<string, any>;

  const [banners, featuredCourses, whyChooseUs, statistics, testimonials, announcements, gallery, courseOptions] = await Promise.all([
    keys.has('hero') ? prisma.banner.findMany(activeOrdered) : [],
    keys.has('featuredCourses')
      ? prisma.course.findMany({
          where: { status: 'PUBLISHED', isFeatured: true },
          select: courseCardSelect,
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
          take: Number(content('featuredCourses').limit) || 6,
        })
      : [],
    keys.has('whyChooseUs') ? prisma.whyChooseUsItem.findMany(activeOrdered) : [],
    keys.has('statistics') ? prisma.statistic.findMany(activeOrdered) : [],
    keys.has('testimonials') ? prisma.testimonial.findMany({ ...activeOrdered, include: { course: { select: { title: true, slug: true } } } }) : [],
    keys.has('announcements')
      ? prisma.announcement.findMany({ where: liveAnnouncementWhere(), orderBy: [{ isPinned: 'desc' }, { publishDate: 'desc' }], take: 3 })
      : [],
    keys.has('gallery')
      ? prisma.galleryItem.findMany({ where: { isActive: true, type: 'IMAGE' }, orderBy: [{ createdAt: 'desc' }], take: Number(content('gallery').limit) || 8 })
      : [],
    keys.has('enquiry') || keys.has('cta')
      ? prisma.course.findMany({ where: { status: 'PUBLISHED' }, select: { id: true, title: true }, orderBy: { title: 'asc' } })
      : [],
  ]);

  const data: Record<string, unknown> = {
    hero: banners,
    featuredCourses,
    whyChooseUs,
    statistics,
    testimonials,
    announcements,
    gallery,
    enquiry: courseOptions,
    cta: courseOptions,
  };
  ok(res, { sections: sections.map((s) => ({ ...s, data: data[s.key] ?? null })) });
});

router.get('/about', async (_req, res) => {
  const [about, achievements, facilities, statistics] = await Promise.all([
    getAbout(),
    prisma.achievement.findMany(activeOrdered),
    prisma.facility.findMany(activeOrdered),
    prisma.statistic.findMany(activeOrdered),
  ]);
  ok(res, { ...about, achievements, facilities, statistics });
});

router.get('/faculty', async (_req, res) => ok(res, await prisma.faculty.findMany(activeOrdered)));

router.get('/testimonials', async (_req, res) =>
  ok(res, await prisma.testimonial.findMany({ ...activeOrdered, include: { course: { select: { title: true, slug: true } } } })),
);

router.get('/course-categories', async (_req, res) => {
  const cats = await prisma.courseCategory.findMany({
    ...activeOrdered,
    include: { _count: { select: { courses: { where: { status: 'PUBLISHED' } } } } },
  });
  ok(res, cats.map(({ _count, ...c }) => ({ ...c, courseCount: _count.courses })));
});

router.get('/courses', validate({ query: publicCourseQuery }), async (req, res) => {
  const { page, limit, q, category, level, featured, sort } = req.validatedQuery;
  const where: any = { status: 'PUBLISHED' };
  if (q) where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { shortDescription: { contains: q, mode: 'insensitive' } }];
  if (category) where.category = { slug: category };
  if (level) where.level = level;
  if (featured) where.isFeatured = featured === 'true';
  const orderBy: any = {
    newest: [{ createdAt: 'desc' }],
    fees_asc: [{ fees: { sort: 'asc', nulls: 'last' } }],
    fees_desc: [{ fees: { sort: 'desc', nulls: 'last' } }],
    duration: [{ durationMonths: { sort: 'asc', nulls: 'last' } }],
    popular: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
  }[sort as string];
  const [items, total] = await Promise.all([
    prisma.course.findMany({ where, orderBy, select: courseCardSelect, ...paginate(page, limit) }),
    prisma.course.count({ where }),
  ]);
  ok(res, items, 'OK', buildMeta(page, limit, total));
});

const slugParam = z.object({ slug: z.string().trim().min(1).max(160) });

router.get('/courses/:slug', validate({ params: slugParam }), async (req, res) => {
  const course = await prisma.course.findFirst({ where: { slug: req.params.slug as string, status: 'PUBLISHED' }, include: courseDetailInclude });
  if (!course) throw ApiError.notFound('Course not found');
  ok(res, course);
});

router.get('/courses/:slug/related', validate({ params: slugParam }), async (req, res) => {
  const course = await prisma.course.findFirst({ where: { slug: req.params.slug as string, status: 'PUBLISHED' }, select: { id: true, categoryId: true } });
  if (!course) throw ApiError.notFound('Course not found');
  let related = await prisma.course.findMany({
    where: { status: 'PUBLISHED', categoryId: course.categoryId, NOT: { id: course.id } },
    select: courseCardSelect,
    take: 3,
    orderBy: { sortOrder: 'asc' },
  });
  if (related.length < 3) {
    const more = await prisma.course.findMany({
      where: { status: 'PUBLISHED', NOT: { id: { in: [course.id, ...related.map((r) => r.id)] } } },
      select: courseCardSelect,
      take: 3 - related.length,
      orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }],
    });
    related = [...related, ...more];
  }
  ok(res, related);
});

router.get('/gallery-categories', async (_req, res) => ok(res, await prisma.galleryCategory.findMany(activeOrdered)));

router.get(
  '/gallery',
  validate({
    query: z.object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(60).default(12),
      category: z.string().trim().max(120).optional(),
      type: z.enum(['IMAGE', 'VIDEO']).optional(),
    }),
  }),
  async (req, res) => {
    const { page, limit, category, type } = req.validatedQuery;
    const where: any = { isActive: true };
    if (category) where.category = { slug: category };
    if (type) where.type = type;
    const [items, total] = await Promise.all([
      prisma.galleryItem.findMany({
        where,
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        include: { category: { select: { name: true, slug: true } } },
        ...paginate(page, limit),
      }),
      prisma.galleryItem.count({ where }),
    ]);
    ok(res, items, 'OK', buildMeta(page, limit, total));
  },
);

router.get(
  '/announcements',
  validate({ query: z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(9) }) }),
  async (req, res) => {
    const { page, limit } = req.validatedQuery;
    const where = liveAnnouncementWhere();
    const [items, total] = await Promise.all([
      prisma.announcement.findMany({ where, orderBy: [{ isPinned: 'desc' }, { publishDate: 'desc' }], ...paginate(page, limit) }),
      prisma.announcement.count({ where }),
    ]);
    ok(res, items, 'OK', buildMeta(page, limit, total));
  },
);

router.get('/announcements/:slug', validate({ params: slugParam }), async (req, res) => {
  const item = await prisma.announcement.findFirst({ where: { ...liveAnnouncementWhere(), slug: req.params.slug as string } });
  if (!item) throw ApiError.notFound('Announcement not found');
  ok(res, item);
});

/** Lightweight list of public URLs for sitemap.xml */
router.get('/sitemap-data', async (_req, res) => {
  const [courses, announcements] = await Promise.all([
    prisma.course.findMany({ where: { status: 'PUBLISHED' }, select: { slug: true, updatedAt: true } }),
    prisma.announcement.findMany({ where: liveAnnouncementWhere(), select: { slug: true, updatedAt: true } }),
  ]);
  ok(res, { courses, announcements });
});

export default router;
