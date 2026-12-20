/** @type {import('next').NextConfig} */
const BACKEND_URL = (process.env.BACKEND_URL || 'http://localhost:5050').replace(/\/$/, '');

// Extra image hosts (e.g. an S3/CDN domain): comma-separated hostnames in NEXT_PUBLIC_IMAGE_HOSTS
const extraHosts = (process.env.NEXT_PUBLIC_IMAGE_HOSTS || '')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean)
  .map((hostname) => ({ protocol: 'https', hostname }));

const backendHost = new URL(BACKEND_URL);

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig = {
  // `NEXT_OUTPUT=standalone` produces a self-contained server for Docker/VPS deployments.
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  reactStrictMode: true,
  poweredByHeader: false,
  // The browser talks only to this origin: API calls and uploads are proxied to the Express backend,
  // so admin auth cookies are first-party (SameSite=Lax) and readable by Next.js middleware.
  async rewrites() {
    return [
      { source: '/api/v1/:path*', destination: `${BACKEND_URL}/api/v1/:path*` },
      { source: '/uploads/:path*', destination: `${BACKEND_URL}/uploads/:path*` },
    ];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: backendHost.protocol.replace(':', ''), hostname: backendHost.hostname },
      { protocol: 'https', hostname: 'img.youtube.com' },
      ...extraHosts,
    ],
  },
  sassOptions: {
    quietDeps: true,
    silenceDeprecations: ['import', 'mixed-decls', 'color-functions', 'global-builtin', 'legacy-js-api'],
  },
  experimental: {
    optimizePackageImports: ['react-icons', 'react-bootstrap', 'recharts'],
  },
};

export default nextConfig;
