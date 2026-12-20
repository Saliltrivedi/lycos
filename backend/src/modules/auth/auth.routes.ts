import { Router } from 'express';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { authenticate, REFRESH_COOKIE } from '../../middlewares/auth';
import { csrfProtection } from '../../middlewares/csrf';
import { loginLimiter, passwordResetLimiter } from '../../middlewares/rateLimit';
import { validate } from '../../middlewares/validate';
import { logActivity } from '../../utils/activity';
import { ok } from '../../utils/response';
import * as service from './auth.service';
import { changePasswordSchema, forgotSchema, loginSchema, profileSchema, resetSchema } from './auth.validation';

const router = Router();
const meta = (req: any) => ({ ip: req.ip, ua: req.get('user-agent') });

router.post('/login', loginLimiter, validate({ body: loginSchema }), async (req, res) => {
  const { email, password, remember } = req.body;
  const user = await service.login(res, email, password, remember, meta(req));
  req.user = user as any;
  void logActivity(req, 'LOGIN', 'Auth', user.id);
  ok(res, user, 'Signed in successfully');
});

router.post('/refresh', async (req, res) => {
  try {
    const user = await service.refresh(res, req.cookies?.[REFRESH_COOKIE], meta(req));
    ok(res, user, 'Session refreshed');
  } catch (err) {
    service.clearSession(res); // stale cookies would otherwise trap the browser in a login redirect loop
    throw err;
  }
});

router.post('/logout', async (req, res) => {
  await service.logout(res, req.cookies?.[REFRESH_COOKIE]);
  ok(res, null, 'Signed out');
});

router.get('/me', authenticate, async (req, res) => {
  const user = await prisma.adminUser.findUniqueOrThrow({ where: { id: req.user!.id }, select: service.publicUserSelect });
  ok(res, user);
});

router.post('/forgot-password', passwordResetLimiter, validate({ body: forgotSchema }), async (req, res) => {
  const link = await service.forgotPassword(req.body.email);
  if (link && !env.isProd) logger.info(`[dev] Password reset link: ${link}`);
  ok(res, null, 'If an account exists for that email, a reset link has been sent.');
});

router.post('/reset-password', passwordResetLimiter, validate({ body: resetSchema }), async (req, res) => {
  await service.resetPassword(req.body.token, req.body.password);
  ok(res, null, 'Password updated. You can now sign in.');
});

router.put('/change-password', authenticate, csrfProtection, validate({ body: changePasswordSchema }), async (req, res) => {
  await service.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
  void logActivity(req, 'UPDATE', 'Password', req.user!.id);
  ok(res, null, 'Password changed successfully');
});

router.put('/profile', authenticate, csrfProtection, validate({ body: profileSchema }), async (req, res) => {
  const user = await prisma.adminUser.update({ where: { id: req.user!.id }, data: req.body, select: service.publicUserSelect });
  void logActivity(req, 'UPDATE', 'Profile', user.id);
  ok(res, user, 'Profile updated');
});

export default router;
