/**
 * GET /api/riders/[id]/earnings - Get rider earnings breakdown
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/db/mongoose.js';
import Rider from '../../../../../lib/db/models/Rider.js';
import RiderEarning from '../../../../../lib/db/models/RiderEarning.js';
import Order from '../../../../../lib/db/models/Order.js';
import { requireAuth } from '../../../../../lib/middleware/rbac.js';

export async function GET(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id }          = await params;
    const { searchParams } = new URL(request.url);
    const period           = searchParams.get('period') || 'today';

    await connectDB();

    // Find rider by id or userId
    let rider = await Rider.findById(id).lean();
    if (!rider) rider = await Rider.findOne({ userId: id }).lean();

    if (!rider) {
      return NextResponse.json(
        { success: false, data: null, message: 'Rider not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Access control
    const adminRoles   = ['super_admin','national_head','regional_manager'];
    const isOwnProfile = rider.userId.toString() === authUser.userId;
    const isAdmin      = adminRoles.includes(authUser.role);

    if (!isOwnProfile && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // ── Calculate date range ──────────────────────────────────────────────
    const now = new Date();
    let startDate;

    switch (period) {
      case 'today':
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 30);
        break;
      case 'all':
        startDate = new Date(0); // Beginning of time
        break;
      default:
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
    }

    // ── Aggregate earnings ────────────────────────────────────────────────
    const [earnings, deliveries, earningsList] = await Promise.all([
      RiderEarning.aggregate([
        {
          $match: {
            riderId:   rider._id,
            createdAt: { $gte: startDate }
          }
        },
        {
          $group: {
            _id:       '$type',
            total:     { $sum: '$amount' },
            count:     { $sum: 1 },
            unpaid:    { $sum: { $cond: ['$isPaid', 0, '$amount'] } }
          }
        }
      ]),

      Order.countDocuments({
        riderId:   rider._id,
        status:    'delivered',
        createdAt: { $gte: startDate }
      }),

      RiderEarning.find({
        riderId:   rider._id,
        createdAt: { $gte: startDate }
      })
      .populate('orderId', 'orderNumber status createdAt')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean()
    ]);

    // Build earnings summary by type
    const summary = {
      base:      0,
      distance:  0,
      incentive: 0,
      tip:       0,
      bonus:     0,
      surge:     0,
      total:     0,
      unpaid:    0
    };

    earnings.forEach(e => {
      summary[e._id]  = e.total;
      summary.total  += e.total;
      summary.unpaid += e.unpaid;
    });

    // ── Daily breakdown for chart ─────────────────────────────────────────
    const dailyBreakdown = await RiderEarning.aggregate([
      {
        $match: {
          riderId:   rider._id,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id:    { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          total:  { $sum: '$amount' },
          count:  { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    return NextResponse.json({
      success: true,
      data:    {
        period,
        summary: { ...summary, deliveries },
        dailyBreakdown,
        recentEarnings: earningsList,
        allTimeStats: {
          totalDeliveries: rider.totalDeliveries,
          totalEarnings:   rider.totalEarnings,
          avgRating:       rider.avgRating,
          score:           rider.score
        }
      },
      message: 'Earnings fetched successfully',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/riders/[id]/earnings error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch earnings', error: error.message },
      { status: 500 }
    );
  }
}