import createMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';

// Locale routing (Next.js 16 replaced the middleware file convention with proxy).
// TODO: also redirect to /login when there is no session cookie (spec §9).
export default createMiddleware(routing);

export const config = {
  // Skip API routes, Next internals, and files with an extension.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
