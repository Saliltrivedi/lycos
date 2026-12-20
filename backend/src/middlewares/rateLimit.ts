import { rateLimit, type Options } from 'express-rate-limit';

const base: Partial<Options> = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res, _next, options) =>
    res.status(429).json({ success: false, message: options.message ?? 'Too many requests, please try again later.' }),
};

export const globalLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 600 });

export const loginLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: 'Too many login attempts. Please try again in 15 minutes.',
});

export const passwordResetLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: 'Too many password reset requests. Please try again later.',
});

export const enquiryLimiter = rateLimit({
  ...base,
  windowMs: 10 * 60 * 1000,
  limit: 5,
  message: 'You have sent several enquiries already. Please try again in a few minutes.',
});

export const verifyLimiter = rateLimit({
  ...base,
  windowMs: 60 * 1000,
  limit: 10,
  message: 'Too many verification attempts. Please wait a minute and try again.',
});
