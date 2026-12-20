export function slugify(input: string): string {
  return input
    .toString()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

/** Returns a slug that is unique for the given delegate by appending -2, -3 ... */
export async function uniqueSlug(
  delegate: { findFirst: (args: any) => Promise<any> },
  base: string,
  excludeId?: string,
): Promise<string> {
  const root = slugify(base) || 'item';
  let slug = root;
  let i = 2;
   
  while (true) {
    const existing = await delegate.findFirst({
      where: { slug, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
      select: { id: true },
    });
    if (!existing) return slug;
    slug = `${root}-${i++}`;
  }
}
