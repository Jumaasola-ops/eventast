import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/jwt';

// Protected routes that require authentication
const PROTECTED_ROUTES = [
  '/dashboard',
  '/organizer',
  '/api/admin',
  '/events/create',
  '/scan'
];

// Public routes (no auth needed)
const PUBLIC_ROUTES = [
  '/auth',
  '/sign-in',
  '/sign-up',
  '/',
  '/about',
  '/events'
];

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Check if route is protected
  const isProtectedRoute = PROTECTED_ROUTES.some(route => pathname.startsWith(route));
  
  if (!isProtectedRoute) {
    return NextResponse.next();
  }

  // Get auth token from cookies
  const token = request.cookies.get('auth_token')?.value;

  // If no token and route is protected, redirect to signin
  if (!token) {
    return NextResponse.redirect(new URL('/auth', request.url));
  }

  // Verify token validity
  try {
    const payload = verifyToken(token);
    
    if (!payload) {
      // Invalid token, redirect to signin
      return NextResponse.redirect(new URL('/auth', request.url));
    }

    // Token is valid, allow request
    return NextResponse.next();
  } catch (error) {
    // Token verification failed, redirect to signin
    console.error('[Middleware] Token verification error:', error);
    return NextResponse.redirect(new URL('/auth', request.url));
  }
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};


