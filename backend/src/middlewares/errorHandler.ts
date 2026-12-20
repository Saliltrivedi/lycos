import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { ApiError } from '../utils/ApiError';
import { zodToFieldErrors } from './validate';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  let status = 500;
  let message = 'Something went wrong. Please try again later.';
  let errors: { field: string; message: string }[] | undefined;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    status = 422;
    message = 'Validation failed';
    errors = zodToFieldErrors(err);
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      status = 409;
      const fields = ((err.meta?.target as string[]) ?? []).filter(Boolean);
      message = `A record with this ${fields.join(', ') || 'value'} already exists`;
      errors = fields.map((f) => ({ field: f, message: 'Must be unique' }));
    } else if (err.code === 'P2025') {
      status = 404;
      message = 'Resource not found';
    } else if (err.code === 'P2003') {
      status = 409;
      message = 'This record is linked to other data and cannot be changed this way';
    }
  } else if (err instanceof MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : err.message;
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
  }

  if (status >= 500) logger.error(err?.message ?? 'Unhandled error', { stack: err?.stack, url: req.originalUrl });

  res.status(status).json({
    success: false,
    message,
    ...(errors?.length ? { errors } : {}),
    ...(!env.isProd && status >= 500 ? { stack: err?.stack } : {}),
  });
}
