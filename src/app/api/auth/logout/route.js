/**
 * POST /api/auth/logout
 * Clears auth cookies and blacklists tokens
 * Works even if tokens are expired
 */

import { NextResponse } from 'next/server';
import {
  clearAuthCookies,
  getAuthUserOptional,
  getRefreshToken
} from '../../../../lib/middleware/auth.js';
import { getRedis } from '../../../../lib/db/redis.js';

export async function POST(request) {
  try {
    // ── Get current user (optional - may already be expired) ──────────────
    const user         = await getAuthUserOptional(request);
    const refreshToken = await getRefreshToken(request);

    // ── Cleanup Redis data ─────────────────────────────────────────────────
    try {
      const redis = await getRedis();

      if (redis && user?.userId) {
        // Delete session
        await redis.del(`session:${user.userId}`);

        // Remove from online riders set if applicable
        if (user.role === 'rider') {
          await redis.srem('rider:online',     user.userId);
          await redis.srem('rider:available',  user.userId);
        }
      }

      // Blacklist refresh token to prevent reuse
      if (redis && refreshToken) {
        await redis.setex(
          `blacklist:${refreshToken}`,
          7 * 24 * 60 * 60, // 7 days
          'revoked'
        );
      }
    } catch (redisError) {
      // Redis failure should not block logout
      console.warn('Redis cleanup failed during logout:', redisError.message);
    }

    // ── Clear cookies and return ───────────────────────────────────────────
    const response = NextResponse.json({
      success: true,
      data:    null,
      message: 'Logged out successfully',
      error:   null
    });

    clearAuthCookies(response);

    return response;

  } catch (error) {
    console.error('logout error:', error);

    // Even on error, clear cookies
    const response = NextResponse.json({
      success: true,
      data:    null,
      message: 'Logged out',
      error:   null
    });

    clearAuthCookies(response);
    return response;
  }
}