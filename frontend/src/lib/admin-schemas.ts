import { z } from 'zod';

const emptyToNull = (v: unknown) => (v === '' || v === undefined ? null : v);

/** Small Zod helpers that mirror the API validation for instant inline errors. */
export const zs = {
  req: (label: string, max = 255) => z.string({ required_error: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `Max ${max} characters`),
  opt: (max = 255) => z.preprocess(emptyToNull, z.string().trim().max(max, `Max ${max} characters`).nullable()),
  url: () =>
    z.preprocess(
      emptyToNull,
      z
        .string()
        .trim()
        .max(1000)
        .refine((v) => /^(https?:\/\/|\/)/.test(v), 'Enter a full URL (https://…) or a path starting with /')
        .nullable(),
    ),
  link: (label = 'Link') => z.preprocess(emptyToNull, z.string().trim().max(300).refine((v) => /^(https?:\/\/|\/|#|tel:|mailto:)/.test(v), `${label} must start with /, #, https://, tel: or mailto:`).nullable()),
  bool: () => z.boolean(),
  int: (min = 0, max = 100_000_000) => z.coerce.number({ invalid_type_error: 'Enter a number' }).int().min(min).max(max),
  optInt: (min = 0, max = 100_000_000) => z.preprocess((v) => (v === '' || v === null || v === undefined || Number.isNaN(v) ? null : Number(v)), z.number().int().min(min).max(max).nullable()),
  uuidOrEmpty: () => z.preprocess(emptyToNull, z.string().uuid().nullable()),
  list: () => z.array(z.string()).transform((a) => a.map((s) => s.trim()).filter(Boolean)),
};

export const toDateInput = (v?: string | null) => (v ? v.slice(0, 10) : '');
