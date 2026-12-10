import path from 'node:path';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const apiUrl = process.env.API_URL ?? 'http://localhost:3001';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../../'),
  allowedDevOrigins: ['**.run.app', '*.run.app', 'localhost', '127.0.0.1'],
  env: {
    ...(process.env.CONTROL_PLANE_API_DIR ? { NEXT_PUBLIC_USE_MOCKS: 'true' } : {}),
  },
  async rewrites() {
    // Same-origin API: cookies live on the web domain, no CORS (spec §3).
    return [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }];
  },
};

export default withNextIntl(nextConfig);
