import bcrypt from 'bcrypt';
import type { Response, CookieOptions } from 'express';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { randomToken, sha256 } from '../../utils/crypto';
import { escapeHtml, sendMail } from '../../utils/mailer';
import { ACCESS_COOKIE, CSRF_COOKIE, REFRESH_COOKIE, signAccessToken } from '../../middlewares/auth';

export const BCRYPT_COST = 12;
const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  avatar: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

function cookieBase(): CookieOptions {
  return {
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    domain: env.COOKIE_DOMAIN || undefined,
    path: '/',
  };
}

export function hashPassword(pw: string) {
  return bcrypt.hash(pw, BCRYPT_COST);
}

/** Issue access + refresh + CSRF cookies for a user. */
async function issueSession(res: Response, user: { id: string; role: any }, remember: boolean, meta: { ip?: string; ua?: string }) {
  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = randomToken();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 86400_000);
  const row = await prisma.refreshToken.create({
    data: { tokenHash: sha256(refreshToken), adminUserId: user.id, expiresAt, ip: meta.ip, userAgent: meta.ua?.slice(0, 255) },
  });
  const persistent = remember ? { maxAge: env.REFRESH_TOKEN_DAYS * 86400_000 } : {};
  res.cookie(ACCESS_COOKIE, accessToken, { ...cookieBase(), httpOnly: true, maxAge: 15 * 60_000 });
  res.cookie(REFRESH_COOKIE, `${refreshToken}.${remember ? 1 : 0}`, { ...cookieBase(), httpOnly: true, ...persistent });
  res.cookie(CSRF_COOKIE, randomToken(24), { ...cookieBase(), httpOnly: false, ...persistent });
  return row;
}

export function clearSession(res: Response) {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, CSRF_COOKIE]) res.clearCookie(name, cookieBase());
}

export async function login(res: Response, email: string, password: string, remember: boolean, meta: { ip?: string; ua?: string }) {
  const user = await prisma.adminUser.findUnique({ where: { email } });
  const invalid = ApiError.unauthorized('Invalid email or password');
  if (!user) {
    await bcrypt.compare(password, '$2b$12$C6UzMDM.H6dfI/f/IKcEeO5j0vC9C2bKXyC1JHZ0yVQbL1Xo2bUWu'); // equalise timing
    throw invalid;
  }
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated. Contact the Super Admin.');
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const mins = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000);
    throw new ApiError(423 as any, `Account locked after too many failed attempts. Try again in ${mins} minute(s).`);
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    const lock = attempts >= MAX_ATTEMPTS;
    await prisma.adminUser.update({
      where: { id: user.id },
      data: { failedLoginAttempts: lock ? 0 : attempts, lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null },
    });
    if (lock) throw new ApiError(423 as any, `Too many failed attempts. Account locked for ${LOCK_MINUTES} minutes.`);
    throw invalid;
  }
  const updated = await prisma.adminUser.update({
    where: { id: user.id },
    data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
    select: publicUserSelect,
  });
  await issueSession(res, user, remember, meta);
  return updated;
}

/** Rotate a refresh token. Re-use of a revoked token revokes every session of that user. */
export async function refresh(res: Response, cookieValue: string | undefined, meta: { ip?: string; ua?: string }) {
  if (!cookieValue) throw ApiError.unauthorized('No session');
  const [token, rememberFlag] = cookieValue.split('.');
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(token ?? '') }, include: { adminUser: true } });
  if (!row) throw ApiError.unauthorized('Invalid session');
  if (row.revokedAt) {
    await prisma.refreshToken.updateMany({ where: { adminUserId: row.adminUserId, revokedAt: null }, data: { revokedAt: new Date() } });
    throw ApiError.unauthorized('Session reuse detected. Please sign in again.');
  }
  if (row.expiresAt < new Date() || !row.adminUser.isActive) throw ApiError.unauthorized('Session expired');
  const next = await issueSession(res, row.adminUser, rememberFlag === '1', meta);
  await prisma.refreshToken.update({ where: { id: row.id }, data: { revokedAt: new Date(), replacedBy: next.id } });
  const { id, name, email, role, avatar, isActive, lastLoginAt, createdAt } = row.adminUser;
  return { id, name, email, role, avatar, isActive, lastLoginAt, createdAt };
}

export async function logout(res: Response, cookieValue: string | undefined) {
  if (cookieValue) {
    const [token] = cookieValue.split('.');
    await prisma.refreshToken.updateMany({ where: { tokenHash: sha256(token ?? ''), revokedAt: null }, data: { revokedAt: new Date() } });
  }
  clearSession(res);
}

export async function forgotPassword(email: string) {
  const user = await prisma.adminUser.findUnique({ where: { email } });
  if (!user || !user.isActive) return; // never reveal whether the email exists
  const token = randomToken(32);
  await prisma.passwordResetToken.create({
    data: { tokenHash: sha256(token), adminUserId: user.id, expiresAt: new Date(Date.now() + 60 * 60_000) },
  });
  const link = `${env.frontendOrigins[0]}/admin/reset-password?token=${encodeURIComponent(token)}`;
  await sendMail(
    user.email,
    'Reset your admin password',
    `<p>Hi ${escapeHtml(user.name)},</p><p>Use the link below to reset your password. It expires in 1 hour.</p>
     <p><a href="${link}">${link}</a></p><p>If you did not request this, you can ignore this email.</p>`,
  );
  return link; // returned only to the logger in development
}

export async function resetPassword(token: string, password: string) {
  const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) throw ApiError.badRequest('This reset link is invalid or has expired');
  await prisma.$transaction([
    prisma.adminUser.update({
      where: { id: row.adminUserId },
      data: { passwordHash: await hashPassword(password), failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    prisma.refreshToken.updateMany({ where: { adminUserId: row.adminUserId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
}

export async function changePassword(userId: string, current: string, next: string) {
  const user = await prisma.adminUser.findUniqueOrThrow({ where: { id: userId } });
  if (!(await bcrypt.compare(current, user.passwordHash))) {
    throw ApiError.unprocessable('Validation failed', [{ field: 'currentPassword', message: 'Current password is incorrect' }]);
  }
  await prisma.adminUser.update({ where: { id: userId }, data: { passwordHash: await hashPassword(next) } });
}
