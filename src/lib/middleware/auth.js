/**
 * Authentication Middleware
 * Handles JWT token generation, verification, and cookie management
 * Used by all protected API routes
 */

import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

// ─── Constants ────────────────────────────────────────────────────────────────
const JWT_SECRET          = process.env.JWT_SECRET          || 'fallback-secret-min-32-chars-change-me';
const JWT_REFRESH_SECRET  = process.env.JWT_REFRESH_SECRET  || 'fallback-refresh-secret-min-32-chars';
const JWT_EXPIRES_IN      = process.env.JWT_EXPIRES_IN      || '15m';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

// Cookie names
const ACCESS_TOKEN_COOKIE  = 'qd_access_token';
const REFRESH_TOKEN_COOKIE = 'qd_refresh_token';

// ─── Token Generation ─────────────────────────────────────────────────────────

/**
 * Generate a short-lived access token (15 minutes)
 * Contains userId and role for quick auth checks
 */
export function generateAccessToken(userId, role) {
  return jwt.sign(
    {
      userId: userId.toString(),
      role,
      type: 'access'
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Generate a long-lived refresh token (7 days)
 * Used to get new access tokens without re-login
 */
export function generateRefreshToken(userId) {
  return jwt.sign(
    {
      userId: userId.toString(),
      type: 'refresh'
    },
    JWT_REFRESH_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN }
  );
}

/**
 * Generate both tokens at once
 * Called after successful OTP verification
 */
export function generateTokenPair(userId, role) {
  return {
    accessToken:  generateAccessToken(userId, role),
    refreshToken: generateRefreshToken(userId)
  };
}

// ─── Token Verification ───────────────────────────────────────────────────────

/**
 * Verify an access token
 * Returns decoded payload or throws error
 */
export function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Make sure it's actually an access token
    if (decoded.type !== 'access') {
      throw new Error('Invalid token type');
    }
    
    return decoded;
  } catch (error) {
    // Provide clear error messages
    if (error.name === 'TokenExpiredError') {
      throw new Error('Access token expired');
    }
    if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid access token');
    }
    throw error;
  }
}

/**
 * Verify a refresh token
 * Returns decoded payload or throws error
 */
export function verifyRefreshToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET);
    
    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }
    
    return decoded;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Refresh token expired - please login again');
    }
    if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid refresh token');
    }
    throw error;
  }
}

/**
 * Decode token WITHOUT verification (for debugging)
 * NEVER use this for authentication
 */
export function decodeToken(token) {
  return jwt.decode(token);
}

// ─── Cookie Management ────────────────────────────────────────────────────────

/**
 * Set HTTP-only auth cookies on a NextResponse
 * httpOnly = JS cannot read these (XSS protection)
 * secure = HTTPS only in production
 * sameSite = CSRF protection
 */
export function setAuthCookies(response, { accessToken, refreshToken }) {
  // Access token cookie - 15 minutes
  response.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 15 * 60, // 15 minutes in seconds
    path: '/'
  });

  // Refresh token cookie - 7 days
  response.cookies.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
    path: '/'
  });

  return response;
}

/**
 * Clear auth cookies on logout
 * Sets cookies with past expiry to force browser deletion
 */
export function clearAuthCookies(response) {
  response.cookies.set(ACCESS_TOKEN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0, // Expire immediately
    path: '/'
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/'
  });

  return response;
}

// ─── Request Authentication ───────────────────────────────────────────────────

/**
 * Extract and verify auth token from a Next.js API request
 * Checks both:
 *   1. Authorization header: "Bearer <token>"
 *   2. HTTP-only cookie: qd_access_token
 *
 * Returns: { userId, role } or throws error
 */
export async function getAuthUser(request) {
  let token = null;

  // Method 1: Check Authorization header
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7); // Remove "Bearer " prefix
  }

  // Method 2: Check cookies (preferred for browser clients)
  if (!token) {
    const cookieStore = await cookies();
    const cookieToken = cookieStore.get(ACCESS_TOKEN_COOKIE);
    if (cookieToken) {
      token = cookieToken.value;
    }
  }

  // No token found at all
  if (!token) {
    throw new Error('No authentication token provided');
  }

  // Verify the token
  const decoded = verifyAccessToken(token);

  return {
    userId: decoded.userId,
    role:   decoded.role
  };
}

/**
 * Get auth user but return null instead of throwing
 * Use for routes that work with or without auth
 */
export async function getAuthUserOptional(request) {
  try {
    return await getAuthUser(request);
  } catch {
    return null;
  }
}

/**
 * Get refresh token from cookies
 * Used by /api/auth/refresh endpoint
 */
export async function getRefreshToken(request) {
  // Check cookie first
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(REFRESH_TOKEN_COOKIE);
  if (cookieToken) return cookieToken.value;

  // Check request body (for mobile clients)
  try {
    const body = await request.json();
    if (body.refreshToken) return body.refreshToken;
  } catch {
    // Body might not be JSON
  }

  return null;
}

// ─── Standard API Response Helpers ───────────────────────────────────────────

/**
 * Standard success response format
 * All API routes return this shape
 */
export function successResponse(data, message = 'Success', status = 200) {
  return Response.json(
    { success: true, data, message, error: null },
    { status }
  );
}

/**
 * Standard error response format
 */
export function errorResponse(message, status = 400, error = null) {
  return Response.json(
    { success: false, data: null, message, error: error || message },
    { status }
  );
}

/**
 * Unauthorized response (401)
 */
export function unauthorizedResponse(message = 'Authentication required') {
  return errorResponse(message, 401);
}

/**
 * Forbidden response (403)
 */
export function forbiddenResponse(message = 'Access denied') {
  return errorResponse(message, 403);
}

/**
 * Not found response (404)
 */
export function notFoundResponse(message = 'Resource not found') {
  return errorResponse(message, 404);
}

/**
 * Server error response (500)
 */
export function serverErrorResponse(message = 'Internal server error') {
  return errorResponse(message, 500);
}