import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { ApiError } from '../utils/ApiError';

export function zodToFieldErrors(err: ZodError) {
  return err.issues.map((i) => ({ field: i.path.join('.') || '_', message: i.message }));
}

/** Validate body / query / params with Zod. Parsed body replaces req.body; parsed query goes to req.validatedQuery. */
export const validate =
  (schemas: { body?: ZodTypeAny; query?: ZodTypeAny; params?: ZodTypeAny }) =>
  (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.params) Object.assign(req.params, schemas.params.parse(req.params));
      if (schemas.query) req.validatedQuery = schemas.query.parse(req.query);
      if (schemas.body) req.body = schemas.body.parse(req.body ?? {});
      next();
    } catch (err) {
      if (err instanceof ZodError) return next(ApiError.unprocessable('Validation failed', zodToFieldErrors(err)));
      next(err);
    }
  };
