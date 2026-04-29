/**
 * GET   /api/riders/[id]/location
 * PATCH /api/riders/[id]/location
 * Fixed import paths — 4 levels deep
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Rider from '../../../../lib/db/models/Rider.js';
import RiderLocation from '../../../../lib/db/models/RiderLocation.js';
import Order from '../../../../lib/db/models/Order.js';
import FraudAlert from '../../../../lib/db/models/FraudAlert.js';

import '../../../../lib/db/models/index.js';

import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';

// ✅ 4 levels: api/riders/[id]/location → src/lib/
import { updateRiderScore } from '../../../../lib/riderScoring.server.js';
import { detectFraud } from '../../../../lib/riderScoring.js';

// ─── GET /api/riders/[id]/location ───────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    try {
      const redis = await getRedis();
      if (redis) {
        const cached = await redis.get(`rider:location:${id}`);
        if (cached) {
          return NextResponse.json({
            success: true,
            data:    JSON.parse(cached),
            message: 'Location fetched from cache',
            error:   null,
            cached:  true
          });
        }
      }
    } catch {}

    await connectDB();

    const rider = await Rider.findById(id)
      .select('currentLocation lastLocationAt isOnline')
      .lean();

    if (!rider) {
      return NextResponse.json(
        { success: false, data: null, message: 'Rider not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data:    {
        lat:       rider.currentLocation?.coordinates?.[1],
        lng:       rider.currentLocation?.coordinates?.[0],
        updatedAt: rider.lastLocationAt,
        isOnline:  rider.isOnline
      },
      message: 'Location fetched',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/riders/[id]/location error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to get location', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PATCH /api/riders/[id]/location ─────────────────────────────────────────
export async function PATCH(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id }  = await params;
    const body    = await request.json();
    const { lat, lng, accuracy, speed, heading } = body;

    if (!lat || !lng) {
      return NextResponse.json(
        { success: false, data: null, message: 'lat and lng are required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json(
        { success: false, data: null, message: 'Invalid coordinates', error: 'INVALID_COORDS' },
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

    if (rider.userId.toString() !== authUser.userId && authUser.role !== 'super_admin') {
      return NextResponse.json(
        { success: false, data: null, message: 'You can only update your own location', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const now = new Date();

    await Rider.findByIdAndUpdate(rider._id, {
      currentLocation: { type: 'Point', coordinates: [lng, lat] },
      lastLocationAt:  now
    });

    const activeOrder = await Order.findOne({
      riderId: rider._id,
      status:  { $in: ['rider_assigned','picked_up','out_for_delivery'] }
    }).select('_id').lean();

    await RiderLocation.create({
      riderId:  rider._id,
      orderId:  activeOrder?._id || null,
      location: { type: 'Point', coordinates: [lng, lat] },
      speed:    speed   || 0,
      heading:  heading || 0,
      accuracy: accuracy|| 0
    });

    const locationData = { lat, lng, speed: speed || 0, heading: heading || 0, updatedAt: now.toISOString(), riderId: rider._id.toString() };

    try {
      const redis = await getRedis();
      if (redis) {
        await redis.setex(`rider:location:${rider._id}`, 300, JSON.stringify(locationData));

        if (activeOrder) {
          await redis.publish(`order:${activeOrder._id}`, JSON.stringify({
            type: 'location_update', riderId: rider._id.toString(), location: { lat, lng }
          }));

          await redis.setex(
            `order:tracking:${activeOrder._id}`,
            86400,
            JSON.stringify({ riderLat: lat, riderLng: lng, updatedAt: now })
          );
        }
      }
    } catch {}

    // Async fraud detection — does not block response
    if (activeOrder) {
      setImmediate(async () => {
        try {
          const recentLocs = await RiderLocation.find({
            riderId:   rider._id,
            orderId:   activeOrder._id,
            createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) }
          }).sort({ createdAt: 1 }).select('location speed createdAt').lean();

          const history = recentLocs.map(l => ({
            lat:       l.location.coordinates[1],
            lng:       l.location.coordinates[0],
            speed:     l.speed,
            timestamp: l.createdAt
          }));

          const fraud = detectFraud(history);

          if (fraud) {
            await FraudAlert.create({
              riderId:     rider._id,
              orderId:     activeOrder._id,
              type:        fraud.type,
              description: fraud.description,
              location:    { type: 'Point', coordinates: [lng, lat] },
              severity:    fraud.severity,
              isResolved:  false
            });

            const scoreEvent = {
              gps_spoofing:    'gps_spoofing',
              no_movement:     'no_movement',
              route_deviation: 'route_deviation'
            }[fraud.type];

            if (scoreEvent) {
              await updateRiderScore(rider._id, scoreEvent, activeOrder._id, fraud.description);
            }

            try {
              const redis = await getRedis();
              if (redis) {
                await redis.publish('admin:alerts', JSON.stringify({
                  type:      'fraud_alert',
                  riderId:   rider._id.toString(),
                  orderId:   activeOrder._id.toString(),
                  fraudType: fraud.type,
                  severity:  fraud.severity
                }));
              }
            } catch {}
          }
        } catch (fraudErr) {
          console.error('Fraud detection error:', fraudErr.message);
        }
      });
    }

    return NextResponse.json({
      success: true,
      data:    locationData,
      message: 'Location updated',
      error:   null
    });

  } catch (error) {
    console.error('PATCH /api/riders/[id]/location error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update location', error: error.message },
      { status: 500 }
    );
  }
}