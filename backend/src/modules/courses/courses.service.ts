import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { cleanHtml } from '../../utils/sanitize';
import { uniqueSlug } from '../../utils/slug';

export const courseDetailInclude = {
  category: true,
  modules: { orderBy: { sortOrder: 'asc' }, include: { topics: { orderBy: { sortOrder: 'asc' } } } },
} satisfies Prisma.CourseInclude;

export const courseCardSelect = {
  id: true,
  title: true,
  slug: true,
  thumbnail: true,
  shortDescription: true,
  duration: true,
  durationMonths: true,
  fees: true,
  discountedFees: true,
  eligibility: true,
  level: true,
  mode: true,
  isFeatured: true,
  category: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.CourseSelect;

type CourseInput = Record<string, any> & { modules?: { title: string; topics: string[] }[] };

function moduleCreates(modules: { title: string; topics: string[] }[]) {
  return modules.map((m, i) => ({
    title: m.title,
    sortOrder: i,
    topics: { create: m.topics.map((t, j) => ({ title: t, sortOrder: j })) },
  }));
}

export async function saveCourse(input: CourseInput, id?: string) {
  const { modules, ...rest } = input;
  const data: Record<string, any> = { ...rest };
  if ('description' in data) data.description = cleanHtml(data.description);
  if (data.slug) data.slug = await uniqueSlug(prisma.course, data.slug, id);
  else if (!id && data.title) data.slug = await uniqueSlug(prisma.course, data.title);
  else delete data.slug;

  if (!id) {
    return prisma.course.create({
      data: { ...(data as any), modules: { create: moduleCreates(modules ?? []) } },
      include: courseDetailInclude,
    });
  }
  const exists = await prisma.course.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw ApiError.notFound('Course not found');
  return prisma.$transaction(async (tx) => {
    if (modules) {
      await tx.courseModule.deleteMany({ where: { courseId: id } });
      data.modules = { create: moduleCreates(modules) };
    }
    return tx.course.update({ where: { id }, data, include: courseDetailInclude });
  });
}
