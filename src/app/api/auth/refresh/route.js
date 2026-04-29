/**
 * POST /api/auth/refresh
 * Refreshes access token using refresh token from cookie
 * Called automatically when access token expires
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import User from '../../../../lib/db/models/User.js';
import {
  verifyRefreshToken,
  generateAccessToken,
  generateRefreshToken,
  setAuthCookies,
  getRefreshToken
} from '../../../../lib/middleware/auth.js';
import { getRedis } from '../../../../lib/db/redis.js';

export async function POST(request) {
  try {
    // ── Get refresh token from cookie or body ─────────────────────────────
    const refreshToken = await getRefreshToken(request);

    if (!refreshToken) {
      return NextResponse.json(
        { success: false, data: null, message: 'No refresh token provided', error: 'NO_TOKEN' },
        { status: 401 }
      );
    }

    // ── Check if token is blacklisted ─────────────────────────────────────
    try {
      const redis = await getRedis();
      if (redis) {
        const blacklisted = await redis.get(`blacklist:${refreshToken}`);
        if (blacklisted) {
          return NextResponse.json(
            { success: false, data: null, message: 'Token has been revoked. Please login again.', error: 'TOKEN_REVOKED' },
            { status: 401 }
          );
        }
      }
    } catch {
      // Redis check failure - continue
    }

    // ── Verify refresh token ──────────────────────────────────────────────
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (error) {
      return NextResponse.json(
        { success: false, data: null, message: error.message, error: 'INVALID_TOKEN' },
        { status: 401 }
      );
    }

    // ── Get user from database ────────────────────────────────────────────
    await connectDB();

    const user = await User.findById(decoded.userId)
      .select('_id name phone role isActive avatarUrl walletBalance')
      .lean();

    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'User not found', error: 'USER_NOT_FOUND' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, data: null, message: 'Account has been suspended', error: 'ACCOUNT_SUSPENDED' },
        { status: 403 }
      );
    }

    // ── Generate new token pair ───────────────────────────────────────────
    const newAccessToken  = generateAccessToken(user._id, user.role);
    const newRefreshToken = generateRefreshToken(user._id);

    // ── Blacklist old refresh token ───────────────────────────────────────
    try {
      const redis = await getRedis();
      if (redis) {
        // Blacklist for 7 days (same as refresh token lifetime)
        await redis.setex(`blacklist:${refreshToken}`, 7 * 24 * 60 * 60, 'revoked');

        // Update session cache
        await redis.setex(
          `session:${user._id}`,
          7 * 24 * 60 * 60,
          JSON.stringify({
            userId:    user._id.toString(),
            role:      user.role,
            name:      user.name,
            refreshAt: new Date().toISOString()
          })
        );
      }
    } catch {
      // Redis failure - continue anyway
    }

    // ── Set new cookies and return ────────────────────────────────────────
    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          _id:          user._id,
          name:         user.name,
          phone:        user.phone,
          role:         user.role,
          avatarUrl:    user.avatarUrl,
          walletBalance:user.walletBalance
        },
        accessToken: newAccessToken
      },
      message: 'Token refreshed successfully',
      error:   null
    });

    setAuthCookies(response, {
      accessToken:  newAccessToken,
      refreshToken: newRefreshToken
    });

    return response;

  } catch (error) {
    console.error('refresh error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Token refresh failed', error: error.message },
      { status: 500 }
    );
  }
}