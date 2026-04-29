/**
 * GET /api/users/me
 * Returns current authenticated user profile
 * Used by AuthContext on app load to restore session
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import User from '../../../../lib/db/models/User.js';
import { getAuthUser } from '../../../../lib/middleware/auth.js';
import { getRedis } from '../../../../lib/db/redis.js';

export async function GET(request) {
  try {
    // ── Verify authentication ─────────────────────────────────────────────
    let authUser;
    try {
      authUser = await getAuthUser(request);
    } catch {
      return NextResponse.json(
        { success: false, data: null, message: 'Not authenticated', error: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // ── Try Redis cache first ─────────────────────────────────────────────
    try {
      const redis = await getRedis();
      if (redis) {
        const cached = await redis.get(`session:${authUser.userId}`);
        if (cached) {
          // Verify the cached session matches the token
          const sessionData = JSON.parse(cached);
          if (sessionData.userId === authUser.userId) {
            // Return from cache but still get full user from DB for accuracy
          }
        }
      }
    } catch {
      // Cache miss
    }

    // ── Get fresh user data from MongoDB ──────────────────────────────────
    await connectDB();

    const user = await User.findById(authUser.userId)
      .select('-__v')
      .lean();

    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'User not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, data: null, message: 'Account suspended', error: 'SUSPENDED' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data:    user,
      message: 'User profile fetched',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/users/me error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch profile', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PATCH /api/users/me - Update own profile ─────────────────────────────────
export async function PATCH(request) {
  try {
    let authUser;
    try {
      authUser = await getAuthUser(request);
    } catch {
      return NextResponse.json(
        { success: false, data: null, message: 'Not authenticated', error: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Whitelist allowed update fields
    const allowed = ['name', 'email', 'avatarUrl', 'fcmToken'];
    const updates = {};

    allowed.forEach(field => {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, data: null, message: 'No valid fields to update', error: 'NO_UPDATES' },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findByIdAndUpdate(
      authUser.userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-__v').lean();

    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'User not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Invalidate Redis cache
    try {
      const redis = await getRedis();
      if (redis) await redis.del(`session:${authUser.userId}`);
    } catch {}

    return NextResponse.json({
      success: true,
      data:    user,
      message: 'Profile updated successfully',
      error:   null
    });

  } catch (error) {
    console.error('PATCH /api/users/me error:', error);

    // Handle duplicate key error (email already exists)
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, data: null, message: 'Email already in use', error: 'DUPLICATE_EMAIL' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update profile', error: error.message },
      { status: 500 }
    );
  }
}