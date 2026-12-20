import { Router, type Request, type Response } from 'express';
import type { Role } from '@prisma/client';
import { z, type ZodObject, type ZodRawShape } from 'zod';
import { prisma } from '../../config/prisma';
import { authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { ApiError } from '../../utils/ApiError';
import { buildMeta, listQuerySchema, paginate } from '../../utils/pagination';
import { created, ok } from '../../utils/response';
import { cleanHtml } from '../../utils/sanitize';
import { uniqueSlug } from '../../utils/slug';
import { logActivity } from '../../utils/activity';
import { revalidateFrontend } from '../../utils/revalidate';

export interface CrudOptions {
  /** Prisma delegate name, e.g. "banner". */
  model: string;
  /** Entity label used in activity logs and messages. */
  entity: string;
  schema: ZodObject<ZodRawShape>;
  searchFields?: string[];
  /** Query-string filters mapped to equality conditions. */
  filters?: Record<string, 'string' | 'boolean'>;
  sortable?: string[];
  defaultOrderBy?: Record<string, 'asc' | 'desc'>[];
  include?: Record<string, unknown>;
  richText?: string[];
  /** Auto-generate a unique `slug` from this field when the slug is empty. */
  slugFrom?: string;
  /** Field toggled by PATCH /:id/status. */
  statusField?: string;
  /** Whether PATCH /reorder is available (model has sortOrder). */
  ordered?: boolean;
  /** Next.js cache tags to purge after writes. */
  tags: string[];
  roles: { read: Role[]; write: Role[]; remove: Role[] };
  /** Extra data shaping before create/update. */
  transform?: (data: Record<string, any>, req: Request, existingId?: string) => Promise<Record<string, any>> | Record<string, any>;
}

const idParam = z.object({ id: z.string().uuid('Invalid id') });
const reorderSchema = z.object({ ids: z.array(z.string().uuid()).min(1).max(500) });
const bulkSchema = z.object({ ids: z.array(z.string().uuid()).min(1).max(500) });

export function createCrudRouter(opts: CrudOptions): Router {
  const router = Router();
  const delegate = () => (prisma as any)[opts.model];
  const statusField = opts.statusField ?? 'isActive';
  const updateSchema = opts.schema.partial();
  const defaultOrder = opts.defaultOrderBy ?? (opts.ordered ? [{ sortOrder: 'asc' }, { createdAt: 'desc' }] : [{ createdAt: 'desc' }]);

  const prepare = async (data: Record<string, any>, req: Request, id?: string) => {
    const out = { ...data };
    for (const f of opts.richText ?? []) if (f in out) out[f] = cleanHtml(out[f]);
    if (opts.slugFrom) {
      if (out.slug) out.slug = await uniqueSlug(delegate(), out.slug, id);
      else if (!id && out[opts.slugFrom]) out.slug = await uniqueSlug(delegate(), out[opts.slugFrom]);
    }
    return opts.transform ? opts.transform(out, req, id) : out;
  };

  const after = (req: Request, action: string, entityId?: string | null, details?: Record<string, unknown>) => {
    void logActivity(req, action, opts.entity, entityId, details);
    revalidateFrontend(opts.tags);
  };

  // LIST
  router.get('/', authorize(...opts.roles.read), validate({ query: listQuerySchema }), async (req: Request, res: Response) => {
    const { page, limit, q, sort, order, ...rest } = req.validatedQuery;
    const where: Record<string, any> = {};
    if (q && opts.searchFields?.length) {
      where.OR = opts.searchFields.map((f) => ({ [f]: { contains: q, mode: 'insensitive' } }));
    }
    for (const [key, type] of Object.entries(opts.filters ?? {})) {
      const v = rest[key];
      if (v === undefined || v === '') continue;
      where[key] = type === 'boolean' ? v === 'true' : String(v);
    }
    const orderBy = sort && opts.sortable?.includes(sort) ? [{ [sort]: order ?? 'asc' }] : defaultOrder;
    const [items, total] = await Promise.all([
      delegate().findMany({ where, orderBy, include: opts.include, ...paginate(page, limit) }),
      delegate().count({ where }),
    ]);
    ok(res, items, 'OK', buildMeta(page, limit, total));
  });

  // REORDER (before /:id)
  if (opts.ordered) {
    router.patch('/reorder', authorize(...opts.roles.write), validate({ body: reorderSchema }), async (req, res) => {
      const { ids } = req.body as { ids: string[] };
      await prisma.$transaction(ids.map((id, index) => delegate().update({ where: { id }, data: { sortOrder: index } })));
      after(req, 'REORDER', null, { count: ids.length });
      ok(res, null, 'Order updated');
    });
  }

  // BULK DELETE
  router.post('/bulk-delete', authorize(...opts.roles.remove), validate({ body: bulkSchema }), async (req, res) => {
    const { ids } = req.body as { ids: string[] };
    const result = await delegate().deleteMany({ where: { id: { in: ids } } });
    after(req, 'BULK_DELETE', null, { ids });
    ok(res, { count: result.count }, `${result.count} item(s) deleted`);
  });

  // GET ONE
  router.get('/:id', authorize(...opts.roles.read), validate({ params: idParam }), async (req, res) => {
    const item = await delegate().findUnique({ where: { id: req.params.id }, include: opts.include });
    if (!item) throw ApiError.notFound(`${opts.entity} not found`);
    ok(res, item);
  });

  // CREATE
  router.post('/', authorize(...opts.roles.write), validate({ body: opts.schema }), async (req, res) => {
    const data = await prepare(req.body, req);
    const item = await delegate().create({ data, include: opts.include });
    after(req, 'CREATE', item.id, { title: item.title ?? item.name ?? item.heading ?? item.studentName });
    created(res, item, `${opts.entity} created successfully`);
  });

  // UPDATE
  router.put('/:id', authorize(...opts.roles.write), validate({ params: idParam, body: updateSchema }), async (req, res) => {
    const id = req.params.id as string;
    const exists = await delegate().findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw ApiError.notFound(`${opts.entity} not found`);
    const data = await prepare(req.body, req, id);
    const item = await delegate().update({ where: { id }, data, include: opts.include });
    after(req, 'UPDATE', id, { fields: Object.keys(req.body) });
    ok(res, item, `${opts.entity} updated successfully`);
  });

  // STATUS
  const statusSchema = opts.schema.pick({ [statusField]: true } as any).required();
  router.patch('/:id/status', authorize(...opts.roles.write), validate({ params: idParam, body: statusSchema }), async (req, res) => {
    const id = req.params.id as string;
    const item = await delegate().update({ where: { id }, data: { [statusField]: req.body[statusField] } });
    after(req, 'STATUS', id, { [statusField]: req.body[statusField] });
    ok(res, item, 'Status updated');
  });

  // DELETE
  router.delete('/:id', authorize(...opts.roles.remove), validate({ params: idParam }), async (req, res) => {
    const id = req.params.id as string;
    await delegate().delete({ where: { id } });
    after(req, 'DELETE', id);
    ok(res, null, `${opts.entity} deleted successfully`);
  });

  return router;
}

// ---------- Reusable Zod field helpers ----------
export const zf = {
  str: (max = 255) => z.string().trim().max(max),
  reqStr: (label: string, max = 255) => z.string().trim().min(1, `${label} is required`).max(max),
  optStr: (max = 255) =>
    z
      .string()
      .trim()
      .max(max)
      .nullish()
      .transform((v) => (v === '' ? null : v)),
  url: () =>
    z
      .string()
      .trim()
      .max(1000)
      .refine((v) => v === '' || /^(https?:\/\/|\/)/.test(v), 'Must be a URL or a path starting with /')
      .nullish()
      .transform((v) => (v === '' ? null : v)),
  bool: () => z.boolean(),
  int: () => z.coerce.number().int(),
  order: () => z.coerce.number().int().min(0).default(0),
  date: () => z.coerce.date(),
  strArray: (maxItems = 50) => z.array(z.string().trim().min(1).max(500)).max(maxItems),
};
