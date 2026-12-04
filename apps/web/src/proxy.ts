import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from '@/i18n/routing';

// Locale routing (Next.js 16 replaced the middleware file convention with proxy).
const handleI18nRouting = createMiddleware(routing);

/** Signed-in areas (spec §9). The layouts do the real checks with GET /api/me. */
const PROTECTED_PREFIXES = ['/onboarding', '/learn', '/teach', '/admin', '/account', '/me'];

/** Better Auth session cookie: `__Secure-` prefixed in production (HTTPS), plain in dev. */
const SESSION_COOKIES = ['__Secure-better-auth.session_token', 'better-auth.session_token'];

const LOCALE_PREFIX = new RegExp(`^/(${routing.locales.join('|')})(?=/|$)`);

function isProtected(path: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const match = LOCALE_PREFIX.exec(pathname);
  const locale = match?.[1] ?? routing.defaultLocale;
  const path = match ? pathname.slice(match[0].length) || '/' : pathname;

  // Quick redirect only: cookie presence, not validity (spec §9).
  const hasSessionCookie = SESSION_COOKIES.some((name) => request.cookies.has(name));
  if (isProtected(path) && !hasSessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/login`;
    url.search = '';
    return NextResponse.redirect(url);
  }

  return handleI18nRouting(request);
}

export const config = {
  // Skip API routes, Next internals, and files with an extension.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
