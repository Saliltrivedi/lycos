import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';
import { safeEqual } from '../utils/crypto';
import { CSRF_COOKIE } from './auth';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Double-submit CSRF protection for cookie-authenticated requests:
 * the non-httpOnly csrf_token cookie must be echoed in the X-CSRF-Token header.
 * Requests authenticated with an Authorization: Bearer header are not CSRF-prone and skip the check.
 */
export function csrfProtection(req: Request, _res: Response, next: NextFunction) {
  if (SAFE.has(req.method)) return next();
  if (req.headers.authorization?.startsWith('Bearer ')) return next();
  const cookie = req.cookies?.[CSRF_COOKIE];
  const header = req.get('x-csrf-token');
  if (!cookie || !header || !safeEqual(cookie, header)) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'));
  }
  next();
}
