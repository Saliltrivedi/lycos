import type { Response } from 'express';

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function ok(res: Response, data: unknown, message = 'OK', meta?: PageMeta, status = 200) {
  return res.status(status).json({ success: true, message, data, ...(meta ? { meta } : {}) });
}

export function created(res: Response, data: unknown, message = 'Created successfully') {
  return ok(res, data, message, undefined, 201);
}

/** Short public caching for anonymous GET endpoints. The frontend relies on ISR on top of this. */
export function publicCache(res: Response, seconds = 60) {
  res.setHeader('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=${seconds * 5}`);
}
