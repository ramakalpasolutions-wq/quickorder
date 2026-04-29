/**
 * PATCH /api/orders/[id]/status
 * Fixed import paths — 5 levels deep from src/
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/db/mongoose.js';
import Order from '../../../../../lib/db/models/Order.js';
import Store from '../../../../../lib/db/models/Store.js';
import Rider from '../../../../../lib/db/models/Rider.js';
import RiderEarning from '../../../../../lib/db/models/RiderEarning.js';
import Notification from '../../../../../lib/db/models/Notification.js';

// Register all models so populate() never throws MissingSchemaError
import '../../../../../lib/db/models/index.js';

import { requireAuth } from '../../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../../lib/db/redis.js';

// ✅ Correct: 5 levels up to reach src/lib/
import { updateRiderScore } from '../../../../../lib/riderScoring.server.js';
import { markRiderAvailable } from '../../../../../lib/vehicleAssignment.server.js';

// ─── Status transition rules ──────────────────────────────────────────────────
const STATUS_RULES = {
  store_owner: {
    pending:   ['accepted', 'cancelled'],
    accepted:  ['preparing', 'cancelled'],
    preparing: ['ready', 'cancelled'],
    ready:     []
  },
  rider: {
    rider_assigned:   ['picked_up'],
    picked_up:        ['out_for_delivery'],
    out_for_delivery: ['delivered']
  },
  customer: {
    pending:  ['cancelled'],
    accepted: ['cancelled']
  },
  super_admin: {
    pending:          ['accepted','preparing','ready','rider_assigned','picked_up','out_for_delivery','delivered','cancelled','refunded'],
    accepted:         ['preparing','ready','rider_assigned','picked_up','out_for_delivery','delivered','cancelled','refunded'],
    preparing:        ['ready','rider_assigned','picked_up','out_for_delivery','delivered','cancelled','refunded'],
    ready:            ['rider_assigned','picked_up','out_for_delivery','delivered','cancelled','refunded'],
    rider_assigned:   ['picked_up','out_for_delivery','delivered','cancelled','refunded'],
    picked_up:        ['out_for_delivery','delivered','cancelled','refunded'],
    out_for_delivery: ['delivered','cancelled','refunded'],
    delivered:        ['refunded'],
    cancelled:        ['refunded'],
    refunded:         []
  }
};

// Timeline field name for each status
const STATUS_TIMELINE_KEY = {
  accepted:         'acceptedAt',
  preparing:        'preparingAt',
  ready:            'readyAt',
  rider_assigned:   'riderAssignedAt',
  picked_up:        'pickedUpAt',
  out_for_delivery: 'outForDeliveryAt',
  delivered:        'deliveredAt',
  cancelled:        'cancelledAt'
};

// ─── PATCH /api/orders/[id]/status ───────────────────────────────────────────
export async function PATCH(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id }  = await params;
    const body    = await request.json();
    const { status: newStatus, reason } = body;

    const validStatuses = [
      'accepted','preparing','ready','rider_assigned',
      'picked_up','out_for_delivery','delivered',
      'cancelled','refunded'
    ];

    if (!validStatuses.includes(newStatus)) {
      return NextResponse.json(
        { success: false, data: null, message: `Invalid status: ${newStatus}`, error: 'INVALID_STATUS' },
        { status: 400 }
      );
    }

    await connectDB();

    const order = await Order.findById(id)
      .populate('storeId',    '_id ownerId name')
      .populate('customerId', '_id name phone')
      .lean();

    if (!order) {
      return NextResponse.json(
        { success: false, data: null, message: 'Order not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // ── Role-based transition check ────────────────────────────────────────
    const role          = authUser.role;
    const currentStatus = order.status;
    let allowedTransitions = [];

    if (role === 'super_admin') {
      allowedTransitions = STATUS_RULES.super_admin[currentStatus] || [];

    } else if (role === 'store_owner') {
      if (order.storeId?.ownerId?.toString() !== authUser.userId) {
        return NextResponse.json(
          { success: false, data: null, message: 'You can only update orders for your store', error: 'FORBIDDEN' },
          { status: 403 }
        );
      }
      allowedTransitions = STATUS_RULES.store_owner[currentStatus] || [];

    } else if (role === 'rider') {
      if (order.riderId?.toString() !== authUser.userId) {
        return NextResponse.json(
          { success: false, data: null, message: 'You can only update your assigned orders', error: 'FORBIDDEN' },
          { status: 403 }
        );
      }
      allowedTransitions = STATUS_RULES.rider[currentStatus] || [];

    } else if (role === 'customer') {
      if (order.customerId?._id?.toString() !== authUser.userId) {
        return NextResponse.json(
          { success: false, data: null, message: 'You can only update your own orders', error: 'FORBIDDEN' },
          { status: 403 }
        );
      }
      allowedTransitions = STATUS_RULES.customer[currentStatus] || [];

    } else if (['national_head','regional_manager','support_agent'].includes(role)) {
      allowedTransitions = ['cancelled', 'refunded'];

    } else {
      return NextResponse.json(
        { success: false, data: null, message: 'Insufficient permissions', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    if (!allowedTransitions.includes(newStatus)) {
      return NextResponse.json(
        {
          success: false,
          data:    { currentStatus, allowedTransitions },
          message: `Cannot change order from '${currentStatus}' to '${newStatus}'`,
          error:   'INVALID_TRANSITION'
        },
        { status: 400 }
      );
    }

    // ── Build MongoDB update ───────────────────────────────────────────────
    const now     = new Date();
    const updates = { status: newStatus };

    const timelineKey = STATUS_TIMELINE_KEY[newStatus];
    if (timelineKey) updates[`timeline.${timelineKey}`] = now;

    if (newStatus === 'cancelled') {
      updates.cancellationReason = reason || 'No reason provided';
      updates.cancelledBy        = role;
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true }
    ).lean();

    // ── Post-update side effects ───────────────────────────────────────────

    if (newStatus === 'delivered') {
      // Increment store revenue
      await Store.findByIdAndUpdate(order.storeId._id, {
        $inc: { totalRevenue: order.subtotal }
      });

      if (order.riderId) {
        const baseEarning = 40;

        await RiderEarning.create({
          riderId:     order.riderId,
          orderId:     id,
          type:        'base',
          amount:      baseEarning,
          description: 'Base delivery fee',
          isPaid:      false
        });

        await Rider.findByIdAndUpdate(order.riderId, {
          $inc: { totalDeliveries: 1, totalEarnings: baseEarning }
        });

        // Score rider and free them up
        await updateRiderScore(order.riderId, 'on_time_delivery', id, 'Order delivered');
        await markRiderAvailable(order.riderId);
      }
    }

    if (newStatus === 'cancelled' && order.riderId) {
      await markRiderAvailable(order.riderId);

      if (['rider_assigned','picked_up'].includes(currentStatus)) {
        await updateRiderScore(
          order.riderId,
          'cancellation_after_accept',
          id,
          'Order cancelled after rider accepted'
        );
      }
    }

    // ── Redis real-time updates ────────────────────────────────────────────
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.setex(`order:status:${id}`, 86400, newStatus);

        await redis.publish(`order:${id}`, JSON.stringify({
          orderId: id, status: newStatus, updatedAt: now.toISOString()
        }));

        if (order.customerId?._id) {
          await redis.publish(`customer:${order.customerId._id}`, JSON.stringify({
            type: 'order_status_update', orderId: id, status: newStatus
          }));
        }
      }
    } catch (redisErr) {
      console.warn('Redis publish failed:', redisErr.message);
    }

    // ── Customer notification ──────────────────────────────────────────────
    try {
      const notifMap = {
        accepted:         { title: '✅ Order Accepted!',       msg: `${order.storeId?.name} accepted your order`          },
        preparing:        { title: '👨‍🍳 Preparing Your Order', msg: 'Your order is being prepared'                        },
        ready:            { title: '📦 Order Ready!',          msg: 'Your order is ready, finding a rider'                },
        rider_assigned:   { title: '🏍️ Rider Assigned!',      msg: 'A rider is heading to the store'                     },
        out_for_delivery: { title: '🚀 Out for Delivery!',    msg: 'Your order is on the way!'                           },
        delivered:        { title: '🎉 Order Delivered!',     msg: 'Delivered! Rate your experience.'                    },
        cancelled:        { title: '❌ Order Cancelled',       msg: reason || 'Your order has been cancelled'             }
      };

      const notif = notifMap[newStatus];
      if (notif && order.customerId?._id) {
        await Notification.create({
          userId:  order.customerId._id,
          title:   notif.title,
          message: notif.msg,
          type:    'order',
          data:    { orderId: id, status: newStatus }
        });
      }
    } catch (notifErr) {
      console.warn('Notification create failed:', notifErr.message);
    }

    return NextResponse.json({
      success: true,
      data:    updatedOrder,
      message: `Order status updated to '${newStatus}'`,
      error:   null
    });

  } catch (error) {
    console.error('PATCH /api/orders/[id]/status error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update order status', error: error.message },
      { status: 500 }
    );
  }
}