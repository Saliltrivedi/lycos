/**
 * Simple content modules built on the generic CRUD factory.
 * Each router is mounted under /api/v1/admin/<path> (see routes.ts).
 */
import { z } from 'zod';
import { ROLES } from '../../middlewares/auth';
import { createCrudRouter, zf } from '../crud/crudFactory';

const active = () => z.boolean().default(true);

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m?.[1] ?? null;
}

export const contentRouters = {
  banners: createCrudRouter({
    model: 'banner',
    entity: 'Banner',
    schema: z.object({
      image: zf.reqStr('Desktop image', 1000),
      mobileImage: zf.url(),
      heading: zf.reqStr('Heading', 150),
      subheading: zf.optStr(200),
      description: zf.optStr(500),
      button1Text: zf.optStr(40),
      button1Link: zf.optStr(300),
      button2Text: zf.optStr(40),
      button2Link: zf.optStr(300),
      overlayColor: zf.optStr(60),
      isActive: active(),
      sortOrder: zf.order(),
    }),
    searchFields: ['heading', 'subheading'],
    filters: { isActive: 'boolean' },
    ordered: true,
    tags: ['home'],
    roles: { read: ROLES.ADMIN, write: ROLES.ADMIN, remove: ROLES.ADMIN },
  }),

  whyChooseUs: createCrudRouter({
    model: 'whyChooseUsItem',
    entity: 'Why Choose Us item',
    schema: z.object({
      icon: zf.reqStr('Icon', 60),
      title: zf.reqStr('Title', 100),
      description: zf.reqStr('Description', 500),
      isActive: active(),
      sortOrder: zf.order(),
    }),
    searchFields: ['title'],
    filters: { isActive: 'boolean' },
    ordered: true,
    tags: ['home'],
    roles: { read: ROLES.ADMIN, write: ROLES.ADMIN, remove: ROLES.ADMIN },
  }),

  statistics: createCrudRouter({
    model: 'statistic',
    entity: 'Statistic',
    schema: z.object({
      label: zf.reqStr('Label', 80),
      value: z.coerce.number().int().min(0).max(100_000_000),
      suffix: zf.optStr(10),
      icon: zf.optStr(60),
      isActive: active(),
      sortOrder: zf.order(),
    }),
    searchFields: ['label'],
    ordered: true,
    tags: ['home', 'about'],
    roles: { read: ROLES.ADMIN, write: ROLES.ADMIN, remove: ROLES.ADMIN },
  }),

  achievements: createCrudRouter({
    model: 'achievement',
    entity: 'Achievement',
    schema: z.object({
      year: zf.optStr(20),
      title: zf.reqStr('Title', 150),
      description: zf.optStr(500),
      icon: zf.optStr(60),
      isActive: active(),
      sortOrder: zf.order(),
    }),
    searchFields: ['title'],
    ordered: true,
    tags: ['about'],
    roles: { read: ROLES.ADMIN, write: ROLES.ADMIN, remove: ROLES.ADMIN },
  }),

  facilities: createCrudRouter({
    model: 'facility',
    entity: 'Facility',
    schema: z.object({
      title: zf.reqStr('Title', 150),
      description: zf.optStr(500),
      image: zf.url(),
      isActive: active(),
      sortOrder: zf.order(),
    }),
    searchFields: ['title'],
    ordered: true,
    tags: ['about'],
    roles: { read: ROLES.ADMIN, write: ROLES.ADMIN, remove: ROLES.ADMIN },
  }),

  faculty: createCrudRouter({
    model: 'faculty',
    entity: 'Faculty member',
    schema: z.object({
      name: zf.reqStr('Name', 100),
      photo: zf.url(),
      designation: zf.reqStr('Designation', 100),
      qualification: zf.optStr(200),
      experience: zf.optStr(100),
      bio: zf.optStr(1000),
      facebook: zf.url(),
      linkedin: zf.url(),
      twitter: zf.url(),
      instagram: zf.url(),
      isActive: active(),
      sortOrder: zf.order(),
    }),
    searchFields: ['name', 'designation'],
    filters: { isActive: 'boolean' },
    ordered: true,
    tags: ['about'],
    roles: { read: ROLES.ADMIN, write: ROLES.ADMIN, remove: ROLES.ADMIN },
  }),

  galleryCategories: createCrudRouter({
    model: 'galleryCategory',
    entity: 'Gallery category',
    schema: z.object({ name: zf.reqStr('Name', 100), slug: zf.str(120).optional(), isActive: active(), sortOrder: zf.order() }),
    searchFields: ['name'],
    ordered: true,
    slugFrom: 'name',
    include: { _count: { select: { items: true } } },
    tags: ['gallery'],
    roles: { read: ROLES.ALL, write: ROLES.ALL, remove: ROLES.ADMIN },
  }),

  gallery: createCrudRouter({
    model: 'galleryItem',
    entity: 'Gallery item',
    schema: z.object({
      type: z.enum(['IMAGE', 'VIDEO']).default('IMAGE'),
      url: zf.reqStr('Image / video URL', 1000),
      thumbnail: zf.url(),
      width: z.coerce.number().int().positive().nullish(),
      height: z.coerce.number().int().positive().nullish(),
      title: zf.optStr(150),
      caption: zf.optStr(500),
      categoryId: z.string().uuid().nullish().or(z.literal('').transform(() => null)),
      isActive: active(),
      sortOrder: zf.order(),
    }),
    searchFields: ['title', 'caption'],
    filters: { categoryId: 'string', type: 'string', isActive: 'boolean' },
    ordered: true,
    include: { category: { select: { id: true, name: true } } },
    tags: ['gallery', 'home'],
    roles: { read: ROLES.ALL, write: ROLES.ALL, remove: ROLES.ALL },
    transform: (data) => {
      if (data.type === 'VIDEO' && data.url && !data.thumbnail) {
        const id = youtubeId(data.url);
        if (id) data.thumbnail = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
      }
      return data;
    },
  }),

  testimonials: createCrudRouter({
    model: 'testimonial',
    entity: 'Testimonial',
    schema: z.object({
      studentName: zf.reqStr('Student name', 100),
      photo: zf.url(),
      courseId: z.string().uuid().nullish().or(z.literal('').transform(() => null)),
      courseName: zf.optStr(150),
      rating: z.coerce.number().int().min(1).max(5).default(5),
      review: zf.reqStr('Review', 1500),
      isActive: active(),
      sortOrder: zf.order(),
    }),
    searchFields: ['studentName', 'review'],
    filters: { isActive: 'boolean' },
    ordered: true,
    include: { course: { select: { id: true, title: true } } },
    tags: ['home'],
    roles: { read: ROLES.ALL, write: ROLES.ALL, remove: ROLES.ALL },
  }),

  announcements: createCrudRouter({
    model: 'announcement',
    entity: 'Announcement',
    schema: z.object({
      title: zf.reqStr('Title', 200),
      slug: zf.str(140).optional(),
      excerpt: zf.optStr(400),
      content: z.string().max(100_000).nullish(),
      image: zf.url(),
      publishDate: z.coerce.date().default(() => new Date()),
      expiryDate: z.coerce.date().nullish().or(z.literal('').transform(() => null)),
      isPinned: z.boolean().default(false),
      showInTicker: z.boolean().default(false),
      status: z.enum(['DRAFT', 'PUBLISHED']).default('PUBLISHED'),
    }),
    searchFields: ['title'],
    filters: { status: 'string' },
    sortable: ['title', 'publishDate', 'createdAt'],
    defaultOrderBy: [{ isPinned: 'desc' }, { publishDate: 'desc' }],
    statusField: 'status',
    slugFrom: 'title',
    richText: ['content'],
    tags: ['announcements', 'home', 'settings'],
    roles: { read: ROLES.ALL, write: ROLES.ALL, remove: ROLES.ALL },
  }),

  homeSections: createCrudRouter({
    model: 'homeSection',
    entity: 'Home section',
    schema: z.object({
      key: zf.reqStr('Key', 40),
      eyebrow: zf.optStr(60),
      title: zf.optStr(200),
      subtitle: zf.optStr(500),
      content: z.record(z.any()).nullish(),
      isEnabled: z.boolean().default(true),
      sortOrder: zf.order(),
    }),
    ordered: true,
    statusField: 'isEnabled',
    tags: ['home'],
    roles: { read: ROLES.ADMIN, write: ROLES.ADMIN, remove: ROLES.SUPER },
    transform: async (data) => {
      const { cleanHtml } = await import('../../utils/sanitize');
      if (data.content && typeof data.content.body === 'string') data.content.body = cleanHtml(data.content.body);
      return data;
    },
  }),
};
