/** Server-side base URL of the Express API. In the browser, calls go to /api/v1 (proxied by Next rewrites). */
export const SERVER_API = `${(process.env.BACKEND_URL || 'http://localhost:5050').replace(/\/$/, '')}/api/v1`;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const REVALIDATE = Number(process.env.REVALIDATE_SECONDS || 300);
