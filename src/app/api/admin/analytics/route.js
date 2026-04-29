/**
 * GET /api/admin/analytics
 * Detailed analytics for admin panel
 * Revenue trends, user growth, category performance
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Order from '../../../../lib/db/models/Order.js';
import User from '../../../../lib/db/models/User.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';

export async function GET(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const adminRoles = ['super_admin','national_head','zonal_head','regional_manager'];
    if (!adminRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Admin access required', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const period   = searchParams.get('period') || '30';  // days
    const days     = Math.min(365, parseInt(period));
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    await connectDB();

    const [
      revenueTrend,
      orderVolume,
      userGrowth,
      categoryPerformance,
      paymentMethods,
      cancellationRate
    ] = await Promise.all([

      // Daily revenue over period
      Order.aggregate([
        {
          $match: {
            createdAt:     { $gte: startDate },
            status:        'delivered',
            paymentStatus: 'paid'
          }
        },
        {
          $group: {
            _id:     { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$totalAmount' },
            orders:  { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Order volume by status
      Order.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),

      // User registration trend
      User.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id:   { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Revenue by category
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
            status:    'delivered'
          }
        },
        {
          $lookup: {
            from:         'stores',
            localField:   'storeId',
            foreignField: '_id',
            as:           'store'
          }
        },
        { $unwind: '$store' },
        {
          $group: {
            _id:      '$store.category',
            revenue:  { $sum: '$totalAmount' },
            orders:   { $sum: 1 },
            avgOrder: { $avg: '$totalAmount' }
          }
        },
        { $sort: { revenue: -1 } }
      ]),

      // Payment method breakdown
      Order.aggregate([
        { $match: { createdAt: { $gte: startDate }, paymentStatus: 'paid' } },
        { $group: { _id: '$paymentMethod', count: { $sum: 1 }, total: { $sum: '$totalAmount' } } }
      ]),

      // Cancellation rate
      Order.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id:       null,
            total:     { $sum: 1 },
            cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } }
          }
        }
      ])
    ]);

    const cancRate = cancellationRate[0]
      ? ((cancellationRate[0].cancelled / cancellationRate[0].total) * 100).toFixed(1)
      : 0;

    return NextResponse.json({
      success: true,
      data:    {
        period: days,
        revenueTrend,
        orderVolume:   orderVolume.reduce((acc, { _id, count }) => {
          acc[_id] = count;
          return acc;
        }, {}),
        userGrowth,
        categoryPerformance,
        paymentMethods,
        cancellationRate: parseFloat(cancRate),
        summary: {
          totalRevenue: revenueTrend.reduce((s, d) => s + d.revenue, 0),
          totalOrders:  revenueTrend.reduce((s, d) => s + d.orders, 0),
          newUsers:     userGrowth.reduce((s, d) => s + d.count, 0)
        }
      },
      message: 'Analytics fetched',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/admin/analytics error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch analytics', error: error.message },
      { status: 500 }
    );
  }
}