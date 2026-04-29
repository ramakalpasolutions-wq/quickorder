/**
 * POST /api/riders/assign
 * Fixed import paths
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import Order from '../../../lib/db/models/Order.js';
import Rider from '../../../lib/db/models/Rider.js';
import Notification from '../../../lib/db/models/Notification.js';
import User from '../../../lib/db/models/User.js';

import '../../../lib/db/models/index.js';

import { requireAuth } from '../../../lib/middleware/rbac.js';
import { getRedis } from '../../../lib/db/redis.js';

// ✅ 3 levels: api/riders/assign → src/lib/
import { assignWithFallback, markRiderBusy } from '../../../lib/vehicleAssignment.server.js';

export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const allowedRoles = ['super_admin','regional_manager','area_manager','store_owner'];
    if (!allowedRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Insufficient permissions', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { orderId, riderId } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, data: null, message: 'orderId is required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    const order = await Order.findById(orderId)
      .populate('storeId', 'name location')
      .lean();

    if (!order) {
      return NextResponse.json(
        { success: false, data: null, message: 'Order not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    if (!['ready','accepted','preparing'].includes(order.status)) {
      return NextResponse.json(
        {
          success: false,
          data:    { currentStatus: order.status },
          message: `Cannot assign rider to order with status '${order.status}'`,
          error:   'INVALID_STATUS'
        },
        { status: 400 }
      );
    }

    // ── Manual assignment ──────────────────────────────────────────────────
    if (riderId) {
      const rider = await Rider.findById(riderId)
        .populate('userId', 'name phone')
        .lean();

      if (!rider) {
        return NextResponse.json(
          { success: false, data: null, message: 'Rider not found', error: 'RIDER_NOT_FOUND' },
          { status: 404 }
        );
      }

      if (!rider.isOnline || rider.isSuspended) {
        return NextResponse.json(
          { success: false, data: null, message: 'Rider is offline or suspended', error: 'RIDER_UNAVAILABLE' },
          { status: 400 }
        );
      }

      await Order.findByIdAndUpdate(orderId, {
        riderId,
        status:                  'rider_assigned',
        'timeline.riderAssignedAt': new Date()
      });

      await markRiderBusy(riderId);

      await Notification.create({
        userId:  rider.userId._id,
        title:   '📦 New Delivery Assignment!',
        message: `You have been assigned order #${order.orderNumber}`,
        type:    'rider',
        data:    { orderId }
      });

      try {
        const redis = await getRedis();
        if (redis) {
          await redis.publish(`rider:${riderId}`, JSON.stringify({
            type: 'order_assigned', orderId, order: { orderNumber: order.orderNumber }
          }));
        }
      } catch {}

      return NextResponse.json({
        success: true,
        data:    { riderId, vehicleType: rider.vehicleType },
        message: `Rider ${rider.userId.name} assigned successfully`,
        error:   null
      });
    }

    // ── Auto assignment ────────────────────────────────────────────────────
    const storeCoords = order.storeId?.location?.coordinates || [77.6197, 12.9352];
    const result      = await assignWithFallback(order.vehicleType, storeCoords);

    if (!result) {
      try {
        const redis = await getRedis();
        if (redis) await redis.lpush(`queue:orders:${order.vehicleType}`, orderId);
      } catch {}

      return NextResponse.json(
        {
          success: false,
          data:    { queued: true },
          message: 'No riders available. Order queued for assignment.',
          error:   'NO_RIDERS_AVAILABLE'
        },
        { status: 202 }
      );
    }

    const { rider, vehicleType: assignedVehicle } = result;

    await Order.findByIdAndUpdate(orderId, {
      riderId:                 rider._id,
      vehicleType:             assignedVehicle,
      status:                  'rider_assigned',
      'timeline.riderAssignedAt': new Date()
    });

    await markRiderBusy(rider._id);

    const riderUser = await User.findById(rider.userId).select('_id name').lean();

    await Notification.create({
      userId:  rider.userId,
      title:   '📦 New Order Request!',
      message: `New order #${order.orderNumber} near you.`,
      type:    'rider',
      data:    { orderId, storeLocation: storeCoords }
    });

    try {
      const redis = await getRedis();
      if (redis) {
        await redis.publish(`rider:${rider._id}`, JSON.stringify({
          type:    'order_request',
          orderId,
          order:   {
            orderNumber: order.orderNumber,
            vehicleType: assignedVehicle,
            totalAmount: order.totalAmount
          }
        }));
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    {
        riderId:     rider._id,
        riderName:   riderUser?.name || 'Rider',
        vehicleType: assignedVehicle,
        wasUpgraded: result.wasUpgraded || false
      },
      message: `Rider assigned successfully`,
      error:   null
    });

  } catch (error) {
    console.error('POST /api/riders/assign error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to assign rider', error: error.message },
      { status: 500 }
    );
  }
}