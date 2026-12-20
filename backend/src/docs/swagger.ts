/**
 * OpenAPI 3 description of the API, served at /api/docs.
 * Paths are generated from a compact route table to keep this file maintainable.
 */
type Op = [method: string, path: string, summary: string, tag: string, opts?: { auth?: boolean; body?: string; paginated?: boolean }];

const crudResources: [string, string][] = [
  ['banners', 'Banners'],
  ['home-sections', 'Home'],
  ['why-choose-us', 'Home'],
  ['statistics', 'Home'],
  ['achievements', 'About'],
  ['facilities', 'About'],
  ['faculty', 'About'],
  ['course-categories', 'Courses'],
  ['courses', 'Courses'],
  ['gallery-categories', 'Gallery'],
  ['gallery', 'Gallery'],
  ['certificates', 'Certificates'],
  ['enquiries', 'Enquiries'],
  ['testimonials', 'Testimonials'],
  ['announcements', 'Announcements'],
  ['admin-users', 'Admin Users'],
];

const ops: Op[] = [
  ['get', '/settings/site', 'Website settings (+ ticker announcements)', 'Public'],
  ['get', '/settings/contact', 'Contact settings', 'Public'],
  ['get', '/seo/{pageKey}', 'SEO for a page (falls back to global)', 'Public'],
  ['get', '/banners', 'Active hero banners', 'Public'],
  ['get', '/home', 'All enabled home sections with their data', 'Public'],
  ['get', '/about', 'About page content', 'Public'],
  ['get', '/faculty', 'Active faculty', 'Public'],
  ['get', '/testimonials', 'Active testimonials', 'Public'],
  ['get', '/course-categories', 'Active course categories', 'Public'],
  ['get', '/courses', 'Published courses (?category&q&level&featured&sort&page&limit)', 'Public', { paginated: true }],
  ['get', '/courses/{slug}', 'Course detail', 'Public'],
  ['get', '/courses/{slug}/related', 'Related courses', 'Public'],
  ['get', '/gallery-categories', 'Gallery categories', 'Public'],
  ['get', '/gallery', 'Gallery items (?category&type&page)', 'Public', { paginated: true }],
  ['get', '/announcements', 'Live announcements', 'Public', { paginated: true }],
  ['get', '/announcements/{slug}', 'Announcement detail', 'Public'],
  ['get', '/certificates/verify/{code}', 'Verify a certificate (rate-limited: 10/min)', 'Public'],
  ['post', '/enquiries', 'Submit an enquiry (rate-limited, honeypot "website")', 'Public', { body: 'Enquiry' }],
  ['post', '/auth/login', 'Sign in (sets httpOnly cookies)', 'Auth', { body: 'Login' }],
  ['post', '/auth/refresh', 'Rotate refresh token', 'Auth'],
  ['post', '/auth/logout', 'Sign out', 'Auth'],
  ['get', '/auth/me', 'Current admin', 'Auth', { auth: true }],
  ['post', '/auth/forgot-password', 'Request a reset link', 'Auth'],
  ['post', '/auth/reset-password', 'Reset password with token', 'Auth'],
  ['put', '/auth/change-password', 'Change own password', 'Auth', { auth: true }],
  ['put', '/auth/profile', 'Update own profile', 'Auth', { auth: true }],
  ['get', '/admin/dashboard/stats', 'Dashboard stat cards', 'Dashboard', { auth: true }],
  ['get', '/admin/dashboard/charts', 'Dashboard charts', 'Dashboard', { auth: true }],
  ['post', '/admin/uploads', 'Upload images/videos (multipart "files")', 'Media', { auth: true }],
  ['get', '/admin/media', 'Media library', 'Media', { auth: true, paginated: true }],
  ['delete', '/admin/media/{id}', 'Delete a file', 'Media', { auth: true }],
  ['get', '/admin/settings/site', 'Website settings', 'Settings', { auth: true }],
  ['put', '/admin/settings/site', 'Update website settings (Super Admin)', 'Settings', { auth: true }],
  ['get', '/admin/settings/contact', 'Contact settings', 'Settings', { auth: true }],
  ['put', '/admin/settings/contact', 'Update contact settings', 'Settings', { auth: true }],
  ['get', '/admin/seo', 'All SEO entries', 'Settings', { auth: true }],
  ['put', '/admin/seo/{pageKey}', 'Update SEO for a page', 'Settings', { auth: true }],
  ['get', '/admin/about', 'About content', 'About', { auth: true }],
  ['put', '/admin/about', 'Update about content', 'About', { auth: true }],
  ['post', '/admin/certificates/import', 'Bulk import (multipart "file": CSV/XLSX)', 'Certificates', { auth: true }],
  ['get', '/admin/certificates/export', 'Export CSV', 'Certificates', { auth: true }],
  ['get', '/admin/certificates/import-template', 'Download import template', 'Certificates', { auth: true }],
  ['get', '/admin/certificates/{id}/qr', 'QR code for the verification link', 'Certificates', { auth: true }],
  ['post', '/admin/certificates/{id}/regenerate-code', 'Generate a new verification code', 'Certificates', { auth: true }],
  ['get', '/admin/enquiries/export', 'Export enquiries CSV', 'Enquiries', { auth: true }],
  ['get', '/admin/activity-logs', 'Activity log', 'Activity', { auth: true, paginated: true }],
];

for (const [res, tag] of crudResources) {
  const base = `/admin/${res}`;
  ops.push(
    ['get', base, `List ${res} (?page&limit&q&sort&order + filters)`, tag, { auth: true, paginated: true }],
    ['post', base, `Create ${res}`, tag, { auth: true, body: 'Generic' }],
    ['get', `${base}/{id}`, `Get one`, tag, { auth: true }],
    ['put', `${base}/{id}`, `Update`, tag, { auth: true, body: 'Generic' }],
    ['patch', `${base}/{id}/status`, `Change status / toggle active`, tag, { auth: true, body: 'Generic' }],
    ['delete', `${base}/{id}`, `Delete`, tag, { auth: true }],
    ['post', `${base}/bulk-delete`, `Bulk delete ({ ids })`, tag, { auth: true, body: 'Ids' }],
  );
  if (!['certificates', 'enquiries', 'admin-users', 'announcements'].includes(res)) {
    ops.push(['patch', `${base}/reorder`, `Reorder ({ ids } in display order)`, tag, { auth: true, body: 'Ids' }]);
  }
}

const paths: Record<string, any> = {};
for (const [method, path, summary, tag, opts = {}] of ops) {
  const params = [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } }));
  paths[path] ??= {};
  paths[path][method] = {
    summary,
    tags: [tag],
    parameters: params,
    ...(opts.auth ? { security: [{ cookieAuth: [] }, { bearerAuth: [] }] } : {}),
    ...(opts.body ? { requestBody: { content: { 'application/json': { schema: { $ref: `#/components/schemas/${opts.body}` } } } } } : {}),
    responses: {
      200: { description: 'Success', content: { 'application/json': { schema: { $ref: opts.paginated ? '#/components/schemas/Paginated' : '#/components/schemas/Success' } } } },
      401: { description: 'Unauthenticated' },
      403: { description: 'Forbidden (role or CSRF)' },
      404: { description: 'Not found' },
      422: { description: 'Validation failed', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
      429: { description: 'Rate limited' },
    },
  };
}

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Lycos Computer Education API',
    version: '1.0.0',
    description:
      'REST API for the institute website and admin dashboard. Admin endpoints use httpOnly cookies (plus an `X-CSRF-Token` header matching the `csrf_token` cookie) or a Bearer access token.',
  },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: {
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'access_token' },
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Success: { type: 'object', properties: { success: { type: 'boolean', example: true }, message: { type: 'string' }, data: {} } },
      Paginated: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: { type: 'array', items: {} },
          meta: { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, totalPages: { type: 'integer' } } },
        },
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          errors: { type: 'array', items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } } },
        },
      },
      Login: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string' }, password: { type: 'string' }, remember: { type: 'boolean' } } },
      Enquiry: {
        type: 'object',
        required: ['name', 'phone'],
        properties: { name: { type: 'string' }, phone: { type: 'string' }, email: { type: 'string' }, courseId: { type: 'string', format: 'uuid' }, message: { type: 'string' }, sourcePage: { type: 'string' } },
      },
      Ids: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string', format: 'uuid' } } } },
      Generic: { type: 'object', additionalProperties: true },
    },
  },
  paths,
};
