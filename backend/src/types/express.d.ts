import type { Role } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; name: string; role: Role };
      /** Parsed + coerced query string (Express 5 makes req.query read-only). */
      validatedQuery?: any;
    }
  }
}

export {};
