import { z } from 'zod';
import { zf } from '../crud/crudFactory';

export const categorySchema = z.object({
  name: zf.reqStr('Name', 100),
  slug: zf.str(120).optional(),
  icon: zf.optStr(60),
  image: zf.url(),
  description: zf.optStr(500),
  isActive: z.boolean().default(true),
  sortOrder: zf.order(),
});

const moduleSchema = z.object({
  title: zf.reqStr('Module title', 200),
  topics: z.array(z.string().trim().min(1).max(300)).max(100).default([]),
});

const money = z.coerce.number().int().min(0).max(10_000_000).nullish();

export const courseSchema = z
  .object({
    title: zf.reqStr('Title', 200),
    slug: zf.str(140).optional(),
    categoryId: z.string().uuid().nullish().or(z.literal('').transform(() => null)),
    thumbnail: zf.url(),
    banner: zf.url(),
    shortDescription: zf.optStr(500),
    description: z.string().max(100_000).nullish(),
    duration: zf.optStr(60),
    durationMonths: z.coerce.number().int().min(0).max(120).nullish(),
    fees: money,
    discountedFees: money,
    eligibility: zf.optStr(300),
    level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS']).default('BEGINNER'),
    mode: z.enum(['OFFLINE', 'ONLINE', 'HYBRID']).default('OFFLINE'),
    batchTiming: zf.optStr(200),
    learningOutcomes: zf.strArray().default([]),
    highlights: zf.strArray().default([]),
    careerOpportunities: zf.strArray().default([]),
    faqs: z.array(z.object({ question: zf.reqStr('Question', 300), answer: zf.reqStr('Answer', 3000) })).max(50).default([]),
    isFeatured: z.boolean().default(false),
    status: z.enum(['DRAFT', 'PUBLISHED', 'INACTIVE']).default('DRAFT'),
    sortOrder: zf.order(),
    metaTitle: zf.optStr(70),
    metaDescription: zf.optStr(170),
    metaKeywords: zf.optStr(300),
    ogImage: zf.url(),
    modules: z.array(moduleSchema).max(50).default([]),
  })
  .refine((d) => d.discountedFees == null || d.fees == null || d.discountedFees <= d.fees, {
    path: ['discountedFees'],
    message: 'Discounted fee cannot be higher than the regular fee',
  });

export const publicCourseQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(9),
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(120).optional(),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS']).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'fees_asc', 'fees_desc', 'duration', 'popular']).default('popular'),
});
