/**
 * GET /api/tracking/[orderId]
 * Returns real-time tracking data for an order
 * Includes rider location, ETA, and order status timeline
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Order from '../../../../lib/db/models/Order.js';
import Rider from '../../../../lib/db/models/Rider.js';
import { getAuthUserOptional } from '../../../../lib/middleware/auth.js';
import { getRedis } from '../../../../lib/db/redis.js';
import { calculateRemainingETA, calculateDistance } from '../../../../lib/etaCalculator.js';

export async function GET(request, { params }) {
  try {
    const { orderId } = await params;

    // Auth is optional for tracking (allows sharing tracking links)
    const authUser = await getAuthUserOptional(request);

    // ── Try Redis cache for quick response ────────────────────────────────
    let cachedStatus   = null;
    let riderLocation  = null;

    try {
      const redis = await getRedis();
      if (redis) {
        const [statusData, trackingData] = await Promise.all([
          redis.get(`order:status:${orderId}`),
          redis.get(`order:tracking:${orderId}`)
        ]);

        if (statusData)   cachedStatus   = statusData;
        if (trackingData) riderLocation  = JSON.parse(trackingData);
      }
    } catch {}

    await connectDB();

    // ── Fetch full order details ───────────────────────────────────────────
    const order = await Order.findById(orderId)
      .select('-__v')
      .populate('storeId', 'name address phone location city imageUrl')
      .populate('customerId', 'name phone')
      .populate({
        path:   'riderId',
        select: 'userId vehicleType vehicleNumber score avgRating currentLocation lastLocationAt isOnline',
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
    if (authUser) {
      const adminRoles  = ['super_admin','national_head','regional_manager','support_agent'];
      const isCustomer  = order.customerId?._id?.toString() === authUser.userId;
      const isRider     = order.riderId?.userId?._id?.toString() === authUser.userId;
      const isAdmin     = adminRoles.includes(authUser.role);

      if (!isCustomer && !isRider && !isAdmin) {
        return NextResponse.json(
          { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
          { status: 403 }
        );
      }
    }

    // ── Get rider's real-time location ────────────────────────────────────
    if (order.riderId && !riderLocation) {
      // Try rider-specific location cache
      try {
        const redis = await getRedis();
        if (redis) {
          const locData = await redis.get(`rider:location:${order.riderId._id}`);
          if (locData) {
            const loc  = JSON.parse(locData);
            riderLocation = { riderLat: loc.lat, riderLng: loc.lng, updatedAt: loc.updatedAt };
          }
        }
      } catch {}

      // Fallback to MongoDB location
      if (!riderLocation && order.riderId.currentLocation?.coordinates) {
        const [lng, lat] = order.riderId.currentLocation.coordinates;
        riderLocation = {
          riderLat:  lat,
          riderLng:  lng,
          updatedAt: order.riderId.lastLocationAt
        };
      }
    }

    // ── Calculate remaining ETA ───────────────────────────────────────────
    let remainingEtaMin = order.estimatedDeliveryMin || 30;

    if (riderLocation && order.deliveryAddress?.lat && order.deliveryAddress?.lng) {
      // Calculate based on rider's current position to customer
      const isPickedUp = ['picked_up','out_for_delivery'].includes(order.status);

      if (isPickedUp) {
        // Rider heading to customer
        remainingEtaMin = calculateRemainingETA(
          { lat: riderLocation.riderLat, lng: riderLocation.riderLng },
          { lat: order.deliveryAddress.lat, lng: order.deliveryAddress.lng },
          order.riderId?.vehicleType || 'scooty'
        );
      } else if (order.storeId?.location?.coordinates) {
        // Rider heading to store
        const [storeLng, storeLat] = order.storeId.location.coordinates;
        const distToStore = calculateDistance(
          riderLocation.riderLat, riderLocation.riderLng,
          storeLat, storeLng
        );
        const distToCustomer = calculateDistance(
          storeLat, storeLng,
          order.deliveryAddress.lat, order.deliveryAddress.lng
        );
        remainingEtaMin = calculateRemainingETA(
          { lat: riderLocation.riderLat, lng: riderLocation.riderLng },
          { lat: storeLat, lng: storeLng },
          order.riderId?.vehicleType || 'scooty'
        ) + calculateRemainingETA(
          { lat: storeLat, lng: storeLng },
          { lat: order.deliveryAddress.lat, lng: order.deliveryAddress.lng },
          order.riderId?.vehicleType || 'scooty'
        );
      }
    }

    // ── Build tracking response ───────────────────────────────────────────
    const trackingData = {
      orderId:          order._id,
      orderNumber:      order.orderNumber,
      status:           cachedStatus || order.status,
      timeline:         order.timeline,
      estimatedMinutes: remainingEtaMin,

      // Store info
      store: {
        name:       order.storeId?.name,
        address:    order.storeId?.address,
        phone:      order.storeId?.phone,
        location:   order.storeId?.location?.coordinates
          ? {
              lat: order.storeId.location.coordinates[1],
              lng: order.storeId.location.coordinates[0]
            }
          : null
      },

      // Delivery destination
      destination: {
        fullAddress: order.deliveryAddress?.fullAddress,
        landmark:    order.deliveryAddress?.landmark,
        lat:         order.deliveryAddress?.lat,
        lng:         order.deliveryAddress?.lng,
        instructions:order.deliveryAddress?.instructions
      },

      // Rider info (only show when rider is assigned)
      rider: order.riderId ? {
        name:        order.riderId.userId?.name,
        phone:       order.riderId.userId?.phone,
        avatarUrl:   order.riderId.userId?.avatarUrl,
        vehicleType: order.riderId.vehicleType,
        vehicleNo:   order.riderId.vehicleNumber,
        rating:      order.riderId.avgRating,
        score:       order.riderId.score,
        location:    riderLocation ? {
          lat:       riderLocation.riderLat,
          lng:       riderLocation.riderLng,
          updatedAt: riderLocation.updatedAt
        } : null
      } : null,

      // Order summary
      summary: {
        items:        order.items?.length || 0,
        totalAmount:  order.totalAmount,
        paymentMethod:order.paymentMethod,
        vehicleType:  order.vehicleType
      },

      // Terminal states
      isDelivered:  order.status === 'delivered',
      isCancelled:  order.status === 'cancelled',
      canCancel:    ['pending','accepted'].includes(order.status),
      isRated:      order.isRated
    };

    // ── Cache tracking data ────────────────────────────────────────────────
    if (riderLocation) {
      try {
        const redis = await getRedis();
        if (redis) {
          await redis.setex(
            `order:tracking:${orderId}`,
            86400,
            JSON.stringify(riderLocation)
          );
        }
      } catch {}
    }

    return NextResponse.json({
      success: true,
      data:    trackingData,
      message: 'Tracking data fetched',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/tracking/[orderId] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch tracking data', error: error.message },
      { status: 500 }
    );
  }
}