/**
 * GET /api/admin/orders - Admin view of all orders with full filters
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Order from '../../../../lib/db/models/Order.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { parsePagination, buildPaginationMeta } from '../../../../lib/helpers.js';

export async function GET(request) {
  try {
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

    const status        = searchParams.get('status');
    const category      = searchParams.get('category');
    const paymentStatus = searchParams.get('paymentStatus');
    const dateFrom      = searchParams.get('dateFrom');
    const dateTo        = searchParams.get('dateTo');
    const search        = searchParams.get('search');
    const minAmount     = searchParams.get('minAmount');
    const maxAmount     = searchParams.get('maxAmount');

    await connectDB();

    const filter = {};

    if (status)        filter.status        = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo)   filter.createdAt.$lte = new Date(dateTo);
    }

    if (minAmount || maxAmount) {
      filter.totalAmount = {};
      if (minAmount) filter.totalAmount.$gte = Number(minAmount);
      if (maxAmount) filter.totalAmount.$lte = Number(maxAmount);
    }

    if (search) {
      filter.$or = [
        { orderNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .select('-__v')
        .populate('storeId',    'name category')
        .populate('customerId', 'name phone')
        .populate({
          path:     'riderId',
          select:   'userId vehicleType',
          populate: { path: 'userId', select: 'name phone' }
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter)
    ]);

    // Status summary
    const statusSummary = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const statusCounts = statusSummary.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, {});

    return NextResponse.json({
      success: true,
      data:    {
        orders,
        statusCounts,
        pagination: buildPaginationMeta(total, page, limit)
      },
      message: `Found ${total} orders`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/admin/orders error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch orders', error: error.message },
      { status: 500 }
    );
  }
}