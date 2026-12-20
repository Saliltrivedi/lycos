import { env } from '../config/env';
import { logger } from '../config/logger';

/**
 * Ask the Next.js frontend to purge cached pages for the given cache tags (on-demand ISR).
 * Fire-and-forget: a failure never breaks the admin request.
 */
export function revalidateFrontend(tags: string[]): void {
  if (!env.REVALIDATE_SECRET || tags.length === 0) return;
  const origin = (env.REVALIDATE_URL || env.frontendOrigins[0] || '').replace(/\/$/, '');
  if (!origin) return;
  fetch(`${origin}/api/revalidate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-revalidate-secret': env.REVALIDATE_SECRET },
    body: JSON.stringify({ tags }),
    signal: AbortSignal.timeout(5000),
  }).catch((err) => logger.warn(`Revalidation request failed: ${err?.message ?? err}`));
}
