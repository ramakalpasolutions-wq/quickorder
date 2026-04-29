/**
 * GET /api/stores/[id]/orders - Get orders for a specific store
 * Used by store owners to manage their incoming orders
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/db/mongoose.js';
import Order from '../../../../../lib/db/models/Order.js';
import Store from '../../../../../lib/db/models/Store.js';
import { requireAuth } from '../../../../../lib/middleware/rbac.js';
import { parsePagination, buildPaginationMeta } from '../../../../../lib/helpers.js';

export async function GET(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    await connectDB();

    // Verify store ownership or admin
    const store = await Store.findById(id).select('ownerId').lean();
    if (!store) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const adminRoles = ['super_admin','national_head','regional_manager','support_agent'];
    const isOwner    = store.ownerId.toString() === authUser.userId;
    const isAdmin    = adminRoles.includes(authUser.role);

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const status  = searchParams.get('status');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo   = searchParams.get('dateTo');

    // Build filter
    const filter = { storeId: id };

    if (status) {
      // Support multiple statuses comma-separated
      const statuses = status.split(',').map(s => s.trim());
      filter.status  = { $in: statuses };
    }

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo)   filter.createdAt.$lte = new Date(dateTo);
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .select('-__v')
        .populate('customerId', 'name phone avatarUrl')
        .populate('riderId',    'userId vehicleType vehicleNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter)
    ]);

    // Get status counts for tabs
    const statusCounts = await Order.aggregate([
      { $match: { storeId: store._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const counts = statusCounts.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, {});

    return NextResponse.json({
      success: true,
      data:    {
        orders,
        counts,
        pagination: buildPaginationMeta(total, page, limit)
      },
      message: `Found ${total} orders`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/stores/[id]/orders error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch store orders', error: error.message },
      { status: 500 }
    );
  }
}