/**
 * GET   /api/riders/[id] - Get rider profile
 * PATCH /api/riders/[id] - Update rider (online status, kyc, suspend)
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Rider from '../../../../lib/db/models/Rider.js';
import User from '../../../../lib/db/models/User.js';
import Order from '../../../../lib/db/models/Order.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';

// ─── GET /api/riders/[id] ─────────────────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    await connectDB();

    // Riders can look up by userId OR riderId
    let query;
    if (id === authUser.userId || authUser.role === 'rider') {
      // Rider looking up their own profile
      query = { userId: id };
    } else {
      // Admin looking up by riderId
      query = { _id: id };
    }

    const rider = await Rider.findOne(query)
      .populate('userId',   'name phone email avatarUrl isActive lastLoginAt walletBalance')
      .populate('regionId', 'name city zone')
      .lean();

    if (!rider) {
      return NextResponse.json(
        { success: false, data: null, message: 'Rider not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Access control
    const adminRoles  = ['super_admin','national_head','regional_manager','area_manager','support_agent'];
    const isOwnProfile = rider.userId?._id?.toString() === authUser.userId;
    const isAdmin      = adminRoles.includes(authUser.role);

    if (!isOwnProfile && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // ── Get active order if any ───────────────────────────────────────────
    const activeOrder = await Order.findOne({
      riderId: rider._id,
      status:  {
        $in: ['rider_assigned','picked_up','out_for_delivery']
      }
    })
    .select('orderNumber status storeId deliveryAddress totalAmount')
    .populate('storeId',    'name address')
    .populate('customerId', 'name phone')
    .lean();

    // ── Get realtime location from Redis ──────────────────────────────────
    let realtimeLocation = null;
    try {
      const redis = await getRedis();
      if (redis) {
        const locData = await redis.get(`rider:location:${rider._id}`);
        if (locData) realtimeLocation = JSON.parse(locData);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    { ...rider, activeOrder, realtimeLocation },
      message: 'Rider profile fetched',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/riders/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch rider', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PATCH /api/riders/[id] ───────────────────────────────────────────────────
export async function PATCH(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id }  = await params;
    const body    = await request.json();

    await connectDB();

    // Find rider (support lookup by userId or _id)
    let rider = await Rider.findById(id).lean();
    if (!rider) {
      rider = await Rider.findOne({ userId: id }).lean();
    }

    if (!rider) {
      return NextResponse.json(
        { success: false, data: null, message: 'Rider not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const adminRoles   = ['super_admin','national_head','regional_manager'];
    const isOwnProfile = rider.userId?.toString() === authUser.userId;
    const isAdmin      = adminRoles.includes(authUser.role);

    if (!isOwnProfile && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // ── Fields rider can update ───────────────────────────────────────────
    const riderFields = ['isOnline', 'vehicleNumber', 'vehicleModel',
                         'licenseNumber', 'licenseExpiry', 'bankDetails'];

    // ── Fields only admin can update ──────────────────────────────────────
    const adminFields = [...riderFields, 'isKycVerified', 'isSuspended',
                         'regionId', 'score', 'isAvailable'];

    const allowedFields = isAdmin ? adminFields : riderFields;
    const updates       = {};

    allowedFields.forEach(field => {
      if (body[field] !== undefined) updates[field] = body[field];
    });

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, data: null, message: 'No valid fields to update', error: 'NO_UPDATES' },
        { status: 400 }
      );
    }

    const updatedRider = await Rider.findByIdAndUpdate(
      rider._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('userId', 'name phone').lean();

    // ── Sync online/available status to Redis ─────────────────────────────
    try {
      const redis = await getRedis();
      if (redis) {
        const riderId = rider._id.toString();

        if (updates.isOnline !== undefined) {
          if (updates.isOnline) {
            await redis.sadd('rider:online', riderId);
          } else {
            await redis.srem('rider:online',    riderId);
            await redis.srem('rider:available', riderId);
          }
        }

        if (updates.isAvailable !== undefined && updatedRider.isOnline) {
          if (updates.isAvailable) {
            await redis.sadd('rider:available', riderId);
          } else {
            await redis.srem('rider:available', riderId);
          }
        }

        // Update cached location TTL if rider just went online
        if (updates.isOnline === true) {
          const locData = { lat: 12.9716, lng: 77.5946, updatedAt: new Date() };
          await redis.setex(`rider:location:${riderId}`, 300, JSON.stringify(locData));
        }
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    updatedRider,
      message: 'Rider updated successfully',
      error:   null
    });

  } catch (error) {
    console.error('PATCH /api/riders/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update rider', error: error.message },
      { status: 500 }
    );
  }
}