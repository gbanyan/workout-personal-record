import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';

// Define locales inline to avoid module import issues
const locales = ['en', 'zh-TW'];
const defaultLocale = 'zh-TW';

// Create i18n middleware
const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always'
});

export default async function middleware(request: NextRequest) {
  // First, run i18n middleware to handle locale routing
  const response = intlMiddleware(request);

  // Extract locale from pathname
  const pathname = request.nextUrl.pathname;
  const pathnameLocale = locales.find(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  // If no locale found in pathname, let intl middleware handle it
  if (!pathnameLocale) {
    return response;
  }

  // Get session cookie to check auth status
  const sessionToken = request.cookies.get('better-auth.session_token');
  const isAuthenticated = !!sessionToken;

  // Define protected and auth routes patterns
  const protectedPaths = ['/workouts', '/exercises', '/progress'];
  const authPaths = ['/login', '/signup'];

  // Get the path after locale
  const pathWithoutLocale = pathname.replace(`/${pathnameLocale}`, '') || '/';

  // Check if current path is protected
  const isProtectedRoute = protectedPaths.some(path =>
    pathWithoutLocale.startsWith(path)
  );

  // Check if current path is an auth page
  const isAuthRoute = authPaths.some(path =>
    pathWithoutLocale.startsWith(path)
  );

  // Redirect unauthenticated users from protected routes to login
  if (isProtectedRoute && !isAuthenticated) {
    const url = new URL(`/${pathnameLocale}/login`, request.url);
    url.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(url);
  }

  // Redirect authenticated users from auth pages to workouts
  if (isAuthRoute && isAuthenticated) {
    return NextResponse.redirect(new URL(`/${pathnameLocale}/workouts`, request.url));
  }

  return response;
}

export const config = {
  // Match all pathnames except API routes and static files
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
