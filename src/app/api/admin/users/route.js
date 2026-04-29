/**
 * GET   /api/admin/users  - Admin view of all users
 * PATCH /api/admin/users  - Block/unblock/change role
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import User from '../../../../lib/db/models/User.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';
import { parsePagination, buildPaginationMeta } from '../../../../lib/helpers.js';

export async function GET(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const adminRoles = ['super_admin','national_head','support_agent'];
    if (!adminRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Admin access required', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const role     = searchParams.get('role');
    const isActive = searchParams.get('isActive');
    const search   = searchParams.get('search');

    await connectDB();

    const filter = {};
    if (role) filter.role = role;
    if (isActive !== null && isActive !== '') {
      filter.isActive = isActive === 'true';
    }
    if (search) {
      filter.$or = [
        { name:  { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const [users, total, roleCounts] = await Promise.all([
      User.find(filter)
        .select('-__v')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
      User.aggregate([
        { $group: { _id: '$role', count: { $sum: 1 } } }
      ])
    ]);

    const roleCountMap = roleCounts.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, {});

    return NextResponse.json({
      success: true,
      data:    {
        users,
        roleCounts: roleCountMap,
        pagination: buildPaginationMeta(total, page, limit)
      },
      message: `Found ${total} users`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/admin/users error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch users', error: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    if (authUser.role !== 'super_admin') {
      return NextResponse.json(
        { success: false, data: null, message: 'Super admin access required', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('id');
    const body   = await request.json();
    const { action, role } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, data: null, message: 'User ID required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    if (userId === authUser.userId) {
      return NextResponse.json(
        { success: false, data: null, message: 'Cannot modify your own account via this endpoint', error: 'SELF_MODIFY' },
        { status: 400 }
      );
    }

    await connectDB();

    let updates = {};

    switch (action) {
      case 'block':
        updates = { isActive: false };
        break;
      case 'unblock':
        updates = { isActive: true };
        break;
      case 'change_role':
        const validRoles = ['customer','store_owner','rider','support_agent',
                            'area_manager','regional_manager','zonal_head',
                            'national_head','super_admin'];
        if (!validRoles.includes(role)) {
          return NextResponse.json(
            { success: false, data: null, message: 'Invalid role', error: 'INVALID_ROLE' },
            { status: 400 }
          );
        }
        updates = { role };
        break;
      default:
        return NextResponse.json(
          { success: false, data: null, message: `Unknown action: ${action}`, error: 'INVALID_ACTION' },
          { status: 400 }
        );
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true }
    ).select('-__v').lean();

    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'User not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Invalidate session
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.del(`session:${userId}`);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    user,
      message: `User ${action} successful`,
      error:   null
    });

  } catch (error) {
    console.error('PATCH /api/admin/users error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update user', error: error.message },
      { status: 500 }
    );
  }
}