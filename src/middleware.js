/**
 * Next.js Edge Middleware
 * Runs on every request before page/API rendering
 * Handles route protection and role-based redirects
 * Portal routes use URL prefixes: /admin/, /store/, /rider/, /regional/, /support/
 */

import { NextResponse } from 'next/server';

// ─── Public routes (no auth needed) ──────────────────────────────────────────
const PUBLIC_ROUTES = [
  '/',
  '/login',
  '/register',
  '/api/auth',
  '/api/health',
  '/api/search',
  '/favicon.ico',
  '/icons',
  '/images',
  '/public'
];

// ─── Protected routes (require valid JWT) ─────────────────────────────────────
const PROTECTED_ROUTES = [
  // Customer portal (no prefix)
  '/home',
  '/search',
  '/stores',
  '/cart',
  '/checkout',
  '/orders',
  '/profile',
  '/wallet',
  '/offers',
  '/tracking',

  // Admin portal
  '/admin',

  // Store portal
  '/store',

  // Rider portal
  '/rider',

  // Regional portal
  '/regional',

  // Support portal
  '/support',

  // Protected API routes
  '/api/orders',
  '/api/users',
  '/api/riders',
  '/api/stores',
  '/api/cart',
  '/api/notifications',
  '/api/payments',
  '/api/support',
  '/api/admin',
  '/api/tracking',
  '/api/upload',
  '/api/regions',
  '/api/products'
];

// ─── Role → home page after login ────────────────────────────────────────────
const ROLE_HOME = {
  customer:         '/home',
  store_owner:      '/store/dashboard',
  rider:            '/rider/home',
  super_admin:      '/admin/dashboard',
  national_head:    '/admin/dashboard',
  zonal_head:       '/admin/dashboard',
  regional_manager: '/regional/dashboard',
  area_manager:     '/regional/dashboard',
  support_agent:    '/support/dashboard'
};

// ─── Portal prefix → roles that may access it ────────────────────────────────
const PORTAL_ROLES = {
  '/admin':    ['super_admin', 'national_head', 'zonal_head', 'regional_manager', 'area_manager'],
  '/store':    ['store_owner', 'super_admin'],
  '/rider':    ['rider', 'super_admin'],
  '/regional': ['super_admin', 'national_head', 'zonal_head', 'regional_manager', 'area_manager'],
  '/support':  ['support_agent', 'super_admin', 'national_head']
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Check if pathname matches any pattern in list
function matchesPath(pathname, patterns) {
  return patterns.some(pattern => {
    if (pathname === pattern) return true;
    if (pathname.startsWith(pattern + '/')) return true;
    if (pattern.endsWith('*')) {
      return pathname.startsWith(pattern.slice(0, -1));
    }
    return false;
  });
}

// Return portal prefix if pathname belongs to one, else null
function getPortalPrefix(pathname) {
  return Object.keys(PORTAL_ROLES).find(
    prefix => pathname === prefix || pathname.startsWith(prefix + '/')
  ) || null;
}

// ─── Middleware ───────────────────────────────────────────────────────────────
export function middleware(request) {
  const { pathname } = request.nextUrl;

  // 1. Skip static assets immediately
  if (
    pathname.startsWith('/_next/static') ||
    pathname.startsWith('/_next/image')  ||
    pathname.startsWith('/favicon')      ||
    /\.(svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|eot|css|js|map)$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  // 2. Allow public routes
  if (matchesPath(pathname, PUBLIC_ROUTES)) {
    return NextResponse.next();
  }

  // 3. Skip unprotected routes
  if (!matchesPath(pathname, PROTECTED_ROUTES)) {
    return NextResponse.next();
  }

  // 4. Require access token
  const accessToken = request.cookies.get('qd_access_token')?.value;

  if (!accessToken) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, data: null, message: 'Authentication required.', error: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }
    const url = new URL('/login', request.url);
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }

  // 5. Decode JWT (edge-safe — no crypto.verify, just decode)
  let payload;
  try {
    const parts = accessToken.split('.');
    if (parts.length !== 3) throw new Error('bad format');

    // atob is available in the Next.js Edge runtime
    const base64  = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    payload        = JSON.parse(atob(base64));
  } catch {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, data: null, message: 'Invalid token.', error: 'INVALID_TOKEN' },
        { status: 401 }
      );
    }
    const url = new URL('/login', request.url);
    url.searchParams.set('redirect', pathname);
    const res = NextResponse.redirect(url);
    res.cookies.set('qd_access_token', '', { maxAge: 0, path: '/', httpOnly: true });
    return res;
  }

  // 6. Check expiry
  if (payload.exp && Date.now() >= payload.exp * 1000) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, data: null, message: 'Token expired.', error: 'TOKEN_EXPIRED' },
        { status: 401 }
      );
    }
    const url = new URL('/login', request.url);
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }

  const userRole = payload.role   || '';
  const userId   = payload.userId || '';

  // 7. Portal role check — prevent cross-portal access
  const portalPrefix = getPortalPrefix(pathname);
  if (portalPrefix) {
    const allowed = PORTAL_ROLES[portalPrefix] || [];
    if (!allowed.includes(userRole)) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          {
            success: false,
            data:    null,
            message: `Access denied for role: ${userRole}`,
            error:   'FORBIDDEN'
          },
          { status: 403 }
        );
      }
      // Redirect to their correct home
      const home = ROLE_HOME[userRole] || '/home';
      return NextResponse.redirect(new URL(home, request.url));
    }
  }

  // 8. Forward user identity to API route handlers via headers
  const headers = new Headers(request.headers);
  headers.set('x-user-id',   userId);
  headers.set('x-user-role', userRole);

  return NextResponse.next({ request: { headers } });
}

// ─── Matcher ──────────────────────────────────────────────────────────────────
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|eot|css|js|map)$).*)'
  ]
};