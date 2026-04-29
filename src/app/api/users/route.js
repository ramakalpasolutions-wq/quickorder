/**
 * GET  /api/users  - List all users (admin only)
 * POST /api/users  - Create user (admin only)
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import User from '../../../lib/db/models/User.js';
import { requireAuth } from '../../../lib/middleware/rbac.js';
import { parsePagination, buildPaginationMeta } from '../../../lib/helpers.js';

// ─── GET /api/users ───────────────────────────────────────────────────────────
export async function GET(request) {
  try {
    // ── Auth check: admin roles only ──────────────────────────────────────
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const adminRoles = ['super_admin','national_head','zonal_head',
                        'regional_manager','area_manager','support_agent'];
    if (!adminRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Admin access required', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    // ── Build query ───────────────────────────────────────────────────────
    const filter = {};

    const role     = searchParams.get('role');
    const search   = searchParams.get('search');
    const isActive = searchParams.get('isActive');

    if (role)     filter.role     = role;
    if (isActive !== null && isActive !== undefined && isActive !== '') {
      filter.isActive = isActive === 'true';
    }
    if (search) {
      filter.$or = [
        { name:  { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    await connectDB();

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-__v')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter)
    ]);

    return NextResponse.json({
      success: true,
      data:    { users, pagination: buildPaginationMeta(total, page, limit) },
      message: `Found ${total} users`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/users error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch users', error: error.message },
      { status: 500 }
    );
  }
}

// ─── POST /api/users ──────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    // Only super_admin can create users directly
    if (authUser.role !== 'super_admin') {
      return NextResponse.json(
        { success: false, data: null, message: 'Only super admin can create users', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, phone, email, role, walletBalance } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, data: null, message: 'Name and phone are required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.create({
      name,
      phone,
      email,
      role:          role || 'customer',
      walletBalance: walletBalance || 0,
      isVerified:    true,
      isActive:      true
    });

    return NextResponse.json(
      { success: true, data: user, message: 'User created successfully', error: null },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST /api/users error:', error);

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return NextResponse.json(
        { success: false, data: null, message: `${field} already exists`, error: 'DUPLICATE_KEY' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, data: null, message: 'Failed to create user', error: error.message },
      { status: 500 }
    );
  }
}