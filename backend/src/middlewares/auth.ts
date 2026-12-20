import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';
export const CSRF_COOKIE = 'csrf_token';

interface AccessPayload {
  sub: string;
  role: Role;
}

export function signAccessToken(userId: string, role: Role): string {
  return jwt.sign({ sub: userId, role } satisfies AccessPayload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES as jwt.SignOptions['expiresIn'],
    issuer: 'lycos-api',
  });
}

function extractToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return req.cookies?.[ACCESS_COOKIE];
}

/** Requires a valid access token (cookie or Bearer header) for an active admin user. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) return next(ApiError.unauthorized());
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: 'lycos-api' }) as AccessPayload;
    const user = await prisma.adminUser.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });
    if (!user || !user.isActive) return next(ApiError.unauthorized('Account is inactive'));
    req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
    next();
  } catch {
    next(ApiError.unauthorized('Session expired'));
  }
}

/** Role guard. SUPER_ADMIN always passes. */
export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (req.user.role === 'SUPER_ADMIN' || roles.includes(req.user.role)) return next();
    next(ApiError.forbidden());
  };

export const ROLES = {
  ALL: ['SUPER_ADMIN', 'ADMIN', 'EDITOR'] as Role[],
  ADMIN: ['SUPER_ADMIN', 'ADMIN'] as Role[],
  SUPER: ['SUPER_ADMIN'] as Role[],
};
