/**
 * GET /api/stores/[id]/earnings - Get store earnings and settlements
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/db/mongoose.js';
import Order from '../../../../../lib/db/models/Order.js';
import Store from '../../../../../lib/db/models/Store.js';
import StoreSettlement from '../../../../../lib/db/models/StoreSettlement.js';
import { requireAuth } from '../../../../../lib/middleware/rbac.js';

export async function GET(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    await connectDB();

    // Verify ownership
    const store = await Store.findById(id)
      .select('ownerId name commissionRate')
      .lean();

    if (!store) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const adminRoles = ['super_admin', 'national_head', 'regional_manager'];
    const isOwner    = store.ownerId.toString() === authUser.userId;
    const isAdmin    = adminRoles.includes(authUser.role);

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const period   = searchParams.get('period') || 'week';

    // Calculate date range
    const now = new Date();
    let startDate;

    switch (period) {
      case 'today':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setDate(now.getDate() - 30));
        break;
      case 'year':
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      default:
        startDate = new Date(now.setDate(now.getDate() - 7));
    }

    // ── Aggregate earnings from delivered orders ───────────────────────────
    const earningsAgg = await Order.aggregate([
      {
        $match: {
          storeId:       store._id,
          status:        'delivered',
          paymentStatus: 'paid',
          createdAt:     { $gte: startDate }
        }
      },
      {
        $group: {
          _id:           null,
          grossRevenue:  { $sum: '$subtotal' },
          totalOrders:   { $sum: 1 },
          totalDiscount: { $sum: '$discount' },
          avgOrderValue: { $avg: '$totalAmount' }
        }
      }
    ]);

    const earnings        = earningsAgg[0] || {
      grossRevenue: 0, totalOrders: 0,
      totalDiscount: 0, avgOrderValue: 0
    };

    const commission    = Math.round(earnings.grossRevenue * (store.commissionRate / 100));
    const netRevenue    = earnings.grossRevenue - commission;

    // ── Daily breakdown for chart ─────────────────────────────────────────
    const dailyBreakdown = await Order.aggregate([
      {
        $match: {
          storeId:   store._id,
          status:    'delivered',
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          gross:  { $sum: '$subtotal' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // ── Recent settlements ────────────────────────────────────────────────
    const settlements = await StoreSettlement.find({ storeId: id })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    return NextResponse.json({
      success: true,
      data:    {
        period,
        summary: {
          grossRevenue:  earnings.grossRevenue,
          commission,
          netRevenue,
          totalOrders:   earnings.totalOrders,
          avgOrderValue: Math.round(earnings.avgOrderValue || 0),
          commissionRate: store.commissionRate
        },
        dailyBreakdown,
        settlements
      },
      message: 'Earnings fetched successfully',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/stores/[id]/earnings error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch earnings', error: error.message },
      { status: 500 }
    );
  }
}