/**
 * GET  /api/riders/[id]/score
 * POST /api/riders/[id]/score
 * Fixed import paths — 4 levels deep
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Rider from '../../../../lib/db/models/Rider.js';
import RiderScoreHistory from '../../../../lib/db/models/RiderScoreHistory.js';

import '../../../../lib/db/models/index.js';

import { requireAuth } from '../../../../lib/middleware/rbac.js';

// ✅ Pure functions — from riderScoring.js (no DB)
import { getRiderTier, SCORE_EVENTS } from '../../../../lib/riderScoring.js';

// ✅ DB functions — from riderScoring.server.js
import { updateRiderScore } from '../../../../lib/riderScoring.server.js';

// ─── GET /api/riders/[id]/score ───────────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id }           = await params;
    const { searchParams } = new URL(request.url);
    const days             = parseInt(searchParams.get('days') || '30');

    await connectDB();

    let rider = await Rider.findById(id).populate('userId', 'name phone').lean();
    if (!rider) rider = await Rider.findOne({ userId: id }).populate('userId', 'name phone').lean();

    if (!rider) {
      return NextResponse.json(
        { success: false, data: null, message: 'Rider not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const isOwn  = rider.userId?._id?.toString() === authUser.userId;
    const isAdmin = ['super_admin','national_head','regional_manager'].includes(authUser.role);

    if (!isOwn && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [history, eventCounts] = await Promise.all([
      RiderScoreHistory.find({ riderId: rider._id, createdAt: { $gte: since } })
        .populate('orderId', 'orderNumber')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),

      RiderScoreHistory.aggregate([
        { $match: { riderId: rider._id, createdAt: { $gte: since } } },
        { $group: { _id: '$event', count: { $sum: 1 }, totalPoints: { $sum: '$points' } } }
      ])
    ]);

    const tier      = getRiderTier(rider.score);
    const netChange = history.reduce((sum, h) => sum + h.points, 0);

    return NextResponse.json({
      success: true,
      data:    {
        score:   rider.score,
        tier,
        history,
        eventCounts,
        summary: {
          netChange,
          positiveEvents: history.filter(h => h.points > 0).length,
          negativeEvents: history.filter(h => h.points < 0).length,
          totalEvents:    history.length
        },
        performance: {
          acceptanceRate:     rider.acceptanceRate,
          onTimeRate:         rider.onTimeRate,
          avgRating:          rider.avgRating,
          fraudFlags:         rider.fraudFlags,
          totalCancellations: rider.totalCancellations
        }
      },
      message: 'Score history fetched',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/riders/[id]/score error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch score', error: error.message },
      { status: 500 }
    );
  }
}

// ─── POST /api/riders/[id]/score ──────────────────────────────────────────────
export async function POST(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    if (!['super_admin','national_head'].includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Only admins can manually update rider scores', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { id }   = await params;
    const body     = await request.json();
    const { event, orderId, reason } = body;

    if (!event || !(event in SCORE_EVENTS)) {
      return NextResponse.json(
        {
          success: false,
          data:    { validEvents: Object.keys(SCORE_EVENTS) },
          message: `Invalid event. Must be one of: ${Object.keys(SCORE_EVENTS).join(', ')}`,
          error:   'INVALID_EVENT'
        },
        { status: 400 }
      );
    }

    await connectDB();

    let rider = await Rider.findById(id).lean();
    if (!rider) rider = await Rider.findOne({ userId: id }).lean();

    if (!rider) {
      return NextResponse.json(
        { success: false, data: null, message: 'Rider not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const result = await updateRiderScore(
      rider._id,
      event,
      orderId || null,
      reason  || `Manual score update by admin: ${event}`
    );

    return NextResponse.json({
      success: true,
      data:    result,
      message: `Score updated: ${result.scoreBefore} → ${result.newScore} (${result.pointsChanged > 0 ? '+' : ''}${result.pointsChanged})`,
      error:   null
    });

  } catch (error) {
    console.error('POST /api/riders/[id]/score error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update score', error: error.message },
      { status: 500 }
    );
  }
}