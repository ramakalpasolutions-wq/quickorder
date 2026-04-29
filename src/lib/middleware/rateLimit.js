/**
 * Rate Limiting Middleware
 * Uses Redis to track request counts per IP/phone
 * Prevents abuse of OTP, auth, and API endpoints
 */

import { getRedis } from '../db/redis.js';

// ─── Rate Limit Configurations ────────────────────────────────────────────────
const LIMITS = {
  // OTP: max 5 requests per hour per phone number
  otp: {
    windowSeconds: 3600,  // 1 hour
    maxRequests: 5,
    keyPrefix: 'ratelimit:otp:'
  },

  // Auth routes: max 10 requests per minute per IP
  auth: {
    windowSeconds: 60,    // 1 minute
    maxRequests: 10,
    keyPrefix: 'ratelimit:auth:'
  },

  // General API: max 100 requests per minute per IP
  api: {
    windowSeconds: 60,    // 1 minute
    maxRequests: 100,
    keyPrefix: 'ratelimit:api:'
  },

  // Payments: max 10 per hour per user
  payment: {
    windowSeconds: 3600,
    maxRequests: 10,
    keyPrefix: 'ratelimit:payment:'
  },

  // Search: max 30 per minute per IP
  search: {
    windowSeconds: 60,
    maxRequests: 30,
    keyPrefix: 'ratelimit:search:'
  }
};

// ─── Core Rate Limiter ────────────────────────────────────────────────────────

/**
 * Check and increment rate limit counter
 * Uses Redis INCR with TTL for atomic counting
 *
 * Returns:
 *   { allowed: true, remaining: N, resetIn: N }
 *   { allowed: false, remaining: 0, resetIn: N }
 */
async function checkRateLimit(key, windowSeconds, maxRequests) {
  try {
    const redis = await getRedis();

    if (!redis) {
      // Redis not available - allow request (fail open)
      console.warn('⚠️ Redis unavailable - rate limiting disabled');
      return { allowed: true, remaining: maxRequests, resetIn: 0 };
    }

    // Atomic increment - creates key if not exists
    const current = await redis.incr(key);

    // Set TTL only on first request (when counter = 1)
    if (current === 1) {
      await redis.expire(key, windowSeconds);
    }

    // Get remaining TTL for reset info
    const ttl = await redis.ttl(key);

    if (current > maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetIn: ttl > 0 ? ttl : windowSeconds,
        current
      };
    }

    return {
      allowed: true,
      remaining: maxRequests - current,
      resetIn: ttl > 0 ? ttl : windowSeconds,
      current
    };

  } catch (error) {
    // If Redis fails, allow request (fail open for availability)
    console.error('Rate limit check failed:', error.message);
    return { allowed: true, remaining: maxRequests, resetIn: 0 };
  }
}

// ─── Specific Rate Limiters ───────────────────────────────────────────────────

/**
 * Rate limit OTP requests
 * Max 5 OTP sends per phone per hour
 * Prevents SMS bombing
 */
export async function rateLimitOTP(phone) {
  const config = LIMITS.otp;
  const key = `${config.keyPrefix}${phone}`;
  return checkRateLimit(key, config.windowSeconds, config.maxRequests);
}

/**
 * Rate limit authentication routes
 * Max 10 auth attempts per IP per minute
 * Prevents brute force
 */
export async function rateLimitAuth(ip) {
  const config = LIMITS.auth;
  // Sanitize IP for use as Redis key
  const safeIp = (ip || 'unknown').replace(/[^a-zA-Z0-9:._-]/g, '_');
  const key = `${config.keyPrefix}${safeIp}`;
  return checkRateLimit(key, config.windowSeconds, config.maxRequests);
}

/**
 * Rate limit general API requests
 * Max 100 requests per IP per minute
 * General DDoS protection
 */
export async function rateLimitAPI(ip) {
  const config = LIMITS.api;
  const safeIp = (ip || 'unknown').replace(/[^a-zA-Z0-9:._-]/g, '_');
  const key = `${config.keyPrefix}${safeIp}`;
  return checkRateLimit(key, config.windowSeconds, config.maxRequests);
}

/**
 * Rate limit payment requests
 * Max 10 payment attempts per user per hour
 * Prevents payment abuse
 */
export async function rateLimitPayment(userId) {
  const config = LIMITS.payment;
  const key = `${config.keyPrefix}${userId}`;
  return checkRateLimit(key, config.windowSeconds, config.maxRequests);
}

/**
 * Rate limit search requests
 * Max 30 searches per IP per minute
 */
export async function rateLimitSearch(ip) {
  const config = LIMITS.search;
  const safeIp = (ip || 'unknown').replace(/[^a-zA-Z0-9:._-]/g, '_');
  const key = `${config.keyPrefix}${safeIp}`;
  return checkRateLimit(key, config.windowSeconds, config.maxRequests);
}

// ─── Rate Limit Response Helper ───────────────────────────────────────────────

/**
 * Returns a 429 Too Many Requests response
 * Includes Retry-After header for clients
 */
export function rateLimitResponse(resetIn = 60, message = null) {
  const defaultMessage = `Too many requests. Please try again in ${Math.ceil(resetIn / 60)} minute(s).`;

  return Response.json(
    {
      success: false,
      data: null,
      message: message || defaultMessage,
      error: 'RATE_LIMIT_EXCEEDED'
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(resetIn),
        'X-RateLimit-Reset': String(Date.now() + resetIn * 1000)
      }
    }
  );
}

// ─── Middleware Factory ───────────────────────────────────────────────────────

/**
 * Get client IP from Next.js request
 * Checks multiple headers for proxy support
 */
export function getClientIP(request) {
  // Check common proxy headers first
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    // x-forwarded-for can have multiple IPs: "client, proxy1, proxy2"
    return forwardedFor.split(',')[0].trim();
  }

  const realIP = request.headers.get('x-real-ip');
  if (realIP) return realIP;

  const cfIP = request.headers.get('cf-connecting-ip'); // Cloudflare
  if (cfIP) return cfIP;

  // Fallback
  return '127.0.0.1';
}

/**
 * Apply rate limiting to a route handler
 * Returns error response if rate limited, null if OK
 *
 * Usage in API route:
 *   const limitError = await applyRateLimit(request, 'api');
 *   if (limitError) return limitError;
 */
export async function applyRateLimit(request, type = 'api', identifier = null) {
  const ip = getClientIP(request);
  const key = identifier || ip;

  let result;

  switch (type) {
    case 'otp':
      result = await rateLimitOTP(key);
      break;
    case 'auth':
      result = await rateLimitAuth(key);
      break;
    case 'payment':
      result = await rateLimitPayment(key);
      break;
    case 'search':
      result = await rateLimitSearch(key);
      break;
    default:
      result = await rateLimitAPI(key);
  }

  if (!result.allowed) {
    return rateLimitResponse(result.resetIn);
  }

  return null; // Null = request is allowed
}

/**
 * Reset rate limit for a specific key
 * Used after successful OTP verification to reset attempts
 */
export async function resetRateLimit(type, identifier) {
  try {
    const redis = await getRedis();
    if (!redis) return;

    const config = LIMITS[type];
    if (!config) return;

    const key = `${config.keyPrefix}${identifier}`;
    await redis.del(key);
  } catch (error) {
    console.error('Failed to reset rate limit:', error.message);
  }
}

/**
 * Get current rate limit status without incrementing
 * Useful for displaying remaining attempts to user
 */
export async function getRateLimitStatus(type, identifier) {
  try {
    const redis = await getRedis();
    if (!redis) return null;

    const config = LIMITS[type];
    if (!config) return null;

    const key = `${config.keyPrefix}${identifier}`;

    const [current, ttl] = await Promise.all([
      redis.get(key),
      redis.ttl(key)
    ]);

    const count = parseInt(current || '0', 10);

    return {
      current: count,
      remaining: Math.max(0, config.maxRequests - count),
      resetIn: ttl > 0 ? ttl : 0,
      isLimited: count >= config.maxRequests
    };
  } catch (error) {
    return null;
  }
}