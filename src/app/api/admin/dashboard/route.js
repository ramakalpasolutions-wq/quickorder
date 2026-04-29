/**
 * GET /api/admin/dashboard
 * Returns aggregated platform statistics for admin dashboard
 * Cached in Redis for 30 seconds
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Order from '../../../../lib/db/models/Order.js';
import User from '../../../../lib/db/models/User.js';
import Store from '../../../../lib/db/models/Store.js';
import Rider from '../../../../lib/db/models/Rider.js';
import FraudAlert from '../../../../lib/db/models/FraudAlert.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';

export async function GET(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const adminRoles = ['super_admin','national_head','zonal_head',
                        'regional_manager','area_manager'];
    if (!adminRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Admin access required', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // ── Try Redis cache (30 second TTL) ───────────────────────────────────
    try {
      const redis = await getRedis();
      if (redis) {
        const cached = await redis.get('admin:dashboard');
        if (cached) {
          return NextResponse.json({
            success: true,
            data:    JSON.parse(cached),
            message: 'Dashboard data fetched',
            error:   null,
            cached:  true
          });
        }
      }
    } catch {}

    await connectDB();

    // ── Date ranges ───────────────────────────────────────────────────────
    const now       = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const yesterdayStart = new Date(todayStart);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);

    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);

    const monthStart = new Date(now);
    monthStart.setDate(now.getDate() - 30);

    // ── Run all aggregations in parallel ──────────────────────────────────
    const [
      todayOrders,
      yesterdayOrders,
      weekOrders,
      todayRevenue,
      yesterdayRevenue,
      totalUsers,
      newUsersToday,
      activeStores,
      pendingApprovals,
      onlineRiders,
      recentOrders,
      ordersByStatus,
      ordersByCategory,
      hourlyOrders,
      fraudAlerts,
      topStores
    ] = await Promise.all([

      // Today's order count
      Order.countDocuments({ createdAt: { $gte: todayStart } }),

      // Yesterday's order count
      Order.countDocuments({
        createdAt: { $gte: yesterdayStart, $lt: todayStart }
      }),

      // This week's orders
      Order.countDocuments({ createdAt: { $gte: weekStart } }),

      // Today's revenue (delivered + paid)
      Order.aggregate([
        { $match: { createdAt: { $gte: todayStart }, status: 'delivered', paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),

      // Yesterday's revenue
      Order.aggregate([
        { $match: { createdAt: { $gte: yesterdayStart, $lt: todayStart }, status: 'delivered', paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),

      // Total users
      User.countDocuments({ isActive: true }),

      // New users today
      User.countDocuments({ createdAt: { $gte: todayStart } }),

      // Active approved stores
      Store.countDocuments({ isActive: true, isApproved: true }),

      // Stores pending approval
      Store.countDocuments({ isActive: true, isApproved: false }),

      // Online riders (from DB - Redis would be more accurate but needs connection)
      Rider.countDocuments({ isOnline: true, isSuspended: false }),

      // Recent 10 orders
      Order.find()
        .select('orderNumber status totalAmount createdAt paymentMethod')
        .populate('storeId',    'name category')
        .populate('customerId', 'name phone')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),

      // Orders by status
      Order.aggregate([
        { $match: { createdAt: { $gte: weekStart } } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),

      // Orders by store category
      Order.aggregate([
        { $match: { createdAt: { $gte: monthStart } } },
        {
          $lookup: {
            from:         'stores',
            localField:   'storeId',
            foreignField: '_id',
            as:           'store'
          }
        },
        { $unwind: '$store' },
        { $group: { _id: '$store.category', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } }
      ]),

      // Hourly order distribution (last 24h)
      Order.aggregate([
        { $match: { createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } },
        {
          $group: {
            _id:   { $hour: '$createdAt' },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Unresolved fraud alerts
      FraudAlert.find({ isResolved: false })
        .populate('riderId', 'userId vehicleType score')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      // Top 5 stores by orders today
      Order.aggregate([
        { $match: { createdAt: { $gte: todayStart } } },
        { $group: { _id: '$storeId', orderCount: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
        { $sort: { orderCount: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from:         'stores',
            localField:   '_id',
            foreignField: '_id',
            as:           'store'
          }
        },
        { $unwind: '$store' },
        { $project: { store: { name: 1, category: 1, rating: 1 }, orderCount: 1, revenue: 1 } }
      ])
    ]);

    // ── Process collected data ────────────────────────────────────────────
    const todayRevenueAmt      = todayRevenue[0]?.total     || 0;
    const yesterdayRevenueAmt  = yesterdayRevenue[0]?.total || 0;

    const ordersTrend  = yesterdayOrders > 0
      ? ((todayOrders - yesterdayOrders) / yesterdayOrders * 100).toFixed(1)
      : 0;

    const revenueTrend = yesterdayRevenueAmt > 0
      ? ((todayRevenueAmt - yesterdayRevenueAmt) / yesterdayRevenueAmt * 100).toFixed(1)
      : 0;

    const ordersByStatusMap = ordersByStatus.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, {});

    // Build dashboard response
    const dashboardData = {
      metrics: {
        todayOrders: {
          value:    todayOrders,
          trend:    { value: Math.abs(parseFloat(ordersTrend)), isPositive: parseFloat(ordersTrend) >= 0 },
          label:    'Today vs Yesterday'
        },
        todayRevenue: {
          value:    todayRevenueAmt,
          trend:    { value: Math.abs(parseFloat(revenueTrend)), isPositive: parseFloat(revenueTrend) >= 0 },
          label:    'Today vs Yesterday'
        },
        totalUsers: {
          value:    totalUsers,
          trend:    { value: newUsersToday, isPositive: true },
          label:    `+${newUsersToday} today`
        },
        activeStores: {
          value:    activeStores,
          trend:    pendingApprovals > 0 ? { value: pendingApprovals, isPositive: false } : null,
          label:    pendingApprovals > 0 ? `${pendingApprovals} pending approval` : 'All approved'
        },
        onlineRiders: {
          value: onlineRiders,
          label: 'Currently active'
        },
        weekOrders: {
          value: weekOrders,
          label: 'Last 7 days'
        }
      },
      recentOrders,
      ordersByStatus:   ordersByStatusMap,
      ordersByCategory,
      hourlyOrders,
      topStores,
      fraudAlerts,
      pendingApprovals,
      generatedAt: new Date().toISOString()
    };

    // ── Cache for 30 seconds ──────────────────────────────────────────────
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.setex('admin:dashboard', 30, JSON.stringify(dashboardData));
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    dashboardData,
      message: 'Dashboard data fetched',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/admin/dashboard error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch dashboard data', error: error.message },
      { status: 500 }
    );
  }
}