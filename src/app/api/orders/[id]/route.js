/**
 * GET  /api/orders/[id] - Get single order details
 * POST /api/orders/[id]/rate - Rate a delivered order
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Order from '../../../../lib/db/models/Order.js';
import Review from '../../../../lib/db/models/Review.js';
import Rider from '../../../../lib/db/models/Rider.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';

// ─── GET /api/orders/[id] ─────────────────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    await connectDB();

    const order = await Order.findById(id)
      .select('-__v')
      .populate('storeId',    'name category imageUrl address phone location')
      .populate('customerId', 'name phone avatarUrl')
      .populate({
        path:   'riderId',
        select: 'userId vehicleType vehicleNumber score avgRating currentLocation',
        populate: { path: 'userId', select: 'name phone avatarUrl' }
      })
      .lean();

    if (!order) {
      return NextResponse.json(
        { success: false, data: null, message: 'Order not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // ── Access control ────────────────────────────────────────────────────
    const adminRoles = ['super_admin','national_head','regional_manager',
                        'area_manager','support_agent'];
    const isAdmin    = adminRoles.includes(authUser.role);
    const isCustomer = order.customerId?._id?.toString() === authUser.userId;
    const isRider    = order.riderId?.userId?._id?.toString() === authUser.userId;
    const isStore    = authUser.role === 'store_owner';

    if (!isAdmin && !isCustomer && !isRider && !isStore) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // ── Get rider location from Redis for active orders ───────────────────
    let riderLocation = null;
    if (order.riderId && ['out_for_delivery', 'picked_up'].includes(order.status)) {
      try {
        const redis = await getRedis();
        if (redis) {
          const cached = await redis.get(`rider:location:${order.riderId._id}`);
          if (cached) {
            riderLocation = JSON.parse(cached);
          }
        }
      } catch {}
    }

    return NextResponse.json({
      success: true,
      data:    { ...order, riderLocation },
      message: 'Order fetched successfully',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/orders/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch order', error: error.message },
      { status: 500 }
    );
  }
}

// ─── POST /api/orders/[id]/rate ───────────────────────────────────────────────
export async function POST(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;
    const body   = await request.json();

    const { storeRating, riderRating, storeReview, riderReview } = body;

    if (!storeRating || storeRating < 1 || storeRating > 5) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store rating must be between 1 and 5', error: 'INVALID_RATING' },
        { status: 400 }
      );
    }

    await connectDB();

    const order = await Order.findById(id).lean();

    if (!order) {
      return NextResponse.json(
        { success: false, data: null, message: 'Order not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Verify ownership
    if (order.customerId.toString() !== authUser.userId) {
      return NextResponse.json(
        { success: false, data: null, message: 'You can only rate your own orders', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    if (order.status !== 'delivered') {
      return NextResponse.json(
        { success: false, data: null, message: 'Can only rate delivered orders', error: 'NOT_DELIVERED' },
        { status: 400 }
      );
    }

    if (order.isRated) {
      return NextResponse.json(
        { success: false, data: null, message: 'Order has already been rated', error: 'ALREADY_RATED' },
        { status: 400 }
      );
    }

    // ── Update order with ratings ─────────────────────────────────────────
    await Order.findByIdAndUpdate(id, {
      storeRating,
      riderRating: riderRating || undefined,
      storeReview: storeReview || undefined,
      riderReview: riderReview || undefined,
      isRated:     true
    });

    // ── Create review document ────────────────────────────────────────────
    await Review.create({
      orderId:     id,
      customerId:  authUser.userId,
      storeId:     order.storeId,
      riderId:     order.riderId || undefined,
      storeRating,
      riderRating: riderRating || undefined,
      storeReview: storeReview || undefined,
      riderReview: riderReview || undefined
    });

    // ── Update store average rating ───────────────────────────────────────
    const Store = (await import('../../../../lib/db/models/Store.js')).default;

    const storeRatings = await Review.find({ storeId: order.storeId })
      .select('storeRating').lean();

    const avgRating    = storeRatings.reduce((sum, r) => sum + r.storeRating, 0)
                         / storeRatings.length;

    await Store.findByIdAndUpdate(order.storeId, {
      rating:       Math.round(avgRating * 10) / 10,
      totalRatings: storeRatings.length
    });

    // ── Update rider rating if provided ───────────────────────────────────
    if (order.riderId && riderRating) {
      const riderReviews = await Review.find({ riderId: order.riderId })
        .select('riderRating').lean();

      const validRatings = riderReviews.filter(r => r.riderRating);
      const avgRiderRating = validRatings.reduce((sum, r) => sum + r.riderRating, 0)
                             / validRatings.length;

      await Rider.findByIdAndUpdate(order.riderId, {
        avgRating:    Math.round(avgRiderRating * 10) / 10,
        totalRatings: validRatings.length
      });

      // Update rider score for rating event
      const { updateRiderScore } = await import('../../../../lib/riderScoring.js');
      const event = riderRating >= 5 ? 'five_star_rating' : riderRating <= 2 ? 'low_rating' : null;
      if (event) {
        await updateRiderScore(order.riderId, event, id);
      }
    }

    return NextResponse.json({
      success: true,
      data:    null,
      message: 'Thank you for your rating! ⭐',
      error:   null
    });

  } catch (error) {
    console.error('POST /api/orders/[id]/rate error:', error);

    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, data: null, message: 'Order has already been rated', error: 'ALREADY_RATED' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, data: null, message: 'Failed to submit rating', error: error.message },
      { status: 500 }
    );
  }
}