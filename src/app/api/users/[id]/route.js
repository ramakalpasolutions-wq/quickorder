/**
 * GET    /api/users/[id] - Get user by ID
 * PATCH  /api/users/[id] - Update user
 * DELETE /api/users/[id] - Delete/deactivate user
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import User from '../../../../lib/db/models/User.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';

// ─── GET /api/users/[id] ──────────────────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    // Users can only view their own profile unless admin
    const adminRoles = ['super_admin','national_head','zonal_head',
                        'regional_manager','area_manager','support_agent'];
    const isSelf  = authUser.userId === id;
    const isAdmin = adminRoles.includes(authUser.role);

    if (!isSelf && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    await connectDB();

    const user = await User.findById(id)
      .select(isAdmin ? '-__v' : '-__v -walletBalance')
      .populate('savedStores', 'name category rating')
      .lean();

    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'User not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data:    user,
      message: 'User fetched successfully',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/users/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch user', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PATCH /api/users/[id] ────────────────────────────────────────────────────
export async function PATCH(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    const adminRoles = ['super_admin','national_head'];
    const isSelf  = authUser.userId === id;
    const isAdmin = adminRoles.includes(authUser.role);

    if (!isSelf && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Fields users can update themselves
    const userAllowed = ['name', 'email', 'avatarUrl', 'fcmToken'];

    // Additional fields admins can update
    const adminAllowed = [...userAllowed, 'role', 'isActive', 'isVerified', 'walletBalance'];

    const allowedFields = isAdmin ? adminAllowed : userAllowed;
    const updates = {};

    allowedFields.forEach(field => {
      if (body[field] !== undefined) updates[field] = body[field];
    });

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, data: null, message: 'No valid fields to update', error: 'NO_UPDATES' },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-__v').lean();

    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'User not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Invalidate session cache
    try {
      const redis = await getRedis();
      if (redis) await redis.del(`session:${id}`);
    } catch {}

    return NextResponse.json({
      success: true,
      data:    user,
      message: 'User updated successfully',
      error:   null
    });

  } catch (error) {
    console.error('PATCH /api/users/[id] error:', error);

    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, data: null, message: 'Email already in use', error: 'DUPLICATE_EMAIL' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update user', error: error.message },
      { status: 500 }
    );
  }
}

// ─── DELETE /api/users/[id] ───────────────────────────────────────────────────
export async function DELETE(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    // Only super_admin can delete users
    if (authUser.role !== 'super_admin') {
      return NextResponse.json(
        { success: false, data: null, message: 'Only super admin can delete users', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Prevent self-deletion
    if (authUser.userId === id) {
      return NextResponse.json(
        { success: false, data: null, message: 'Cannot delete your own account', error: 'SELF_DELETE' },
        { status: 400 }
      );
    }

    await connectDB();

    // Soft delete - just deactivate
    const user = await User.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    ).lean();

    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'User not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Cleanup Redis
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.del(`session:${id}`);
        await redis.srem('rider:online', id);
        await redis.srem('rider:available', id);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    null,
      message: 'User deactivated successfully',
      error:   null
    });

  } catch (error) {
    console.error('DELETE /api/users/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to delete user', error: error.message },
      { status: 500 }
    );
  }
}