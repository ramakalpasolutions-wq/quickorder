/**
 * GET   /api/admin/riders  - Admin view of all riders
 * PATCH /api/admin/riders  - Suspend/unsuspend/verify KYC
 *
 * Fixed: updateRiderScore imported from riderScoring.server.js (not riderScoring.js)
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Rider from '../../../../lib/db/models/Rider.js';
import Notification from '../../../../lib/db/models/Notification.js';

// ── Import all models so .populate() never throws MissingSchemaError ──────────
import '../../../../lib/db/models/index.js';

import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';
import { parsePagination, buildPaginationMeta } from '../../../../lib/helpers.js';

// ✅ updateRiderScore is a DB function — lives in riderScoring.server.js
import { updateRiderScore } from '../../../../lib/riderScoring.server.js';

// ─── GET /api/admin/riders ────────────────────────────────────────────────────
export async function GET(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const adminRoles = [
      'super_admin', 'national_head', 'zonal_head',
      'regional_manager', 'area_manager'
    ];
    if (!adminRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Admin access required', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const isOnline    = searchParams.get('isOnline');
    const isSuspended = searchParams.get('isSuspended');
    const vehicleType = searchParams.get('vehicleType');
    const regionId    = searchParams.get('regionId');
    const hasFraud    = searchParams.get('hasFraud');
    const search      = searchParams.get('search');

    await connectDB();

    // ── Build filter ──────────────────────────────────────────────────────────
    const filter = {};

    if (isOnline    !== null && isOnline    !== '') filter.isOnline    = isOnline    === 'true';
    if (isSuspended !== null && isSuspended !== '') filter.isSuspended = isSuspended === 'true';
    if (vehicleType) filter.vehicleType = vehicleType;
    if (regionId)    filter.regionId    = regionId;
    if (hasFraud === 'true') filter.fraudFlags = { $gt: 0 };

    // Search by name/phone via User lookup
    if (search) {
      const { default: User } = await import('../../../../lib/db/models/User.js');
      const matchingUsers = await User.find({
        role: 'rider',
        $or: [
          { name:  { $regex: search, $options: 'i' } },
          { phone: { $regex: search, $options: 'i' } }
        ]
      }).select('_id').lean();

      filter.userId = { $in: matchingUsers.map(u => u._id) };
    }

    const [riders, total, statsArr] = await Promise.all([
      Rider.find(filter)
        .populate('userId',   'name phone email avatarUrl isActive lastLoginAt')
        .populate('regionId', 'name city')
        .sort({ score: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Rider.countDocuments(filter),

      Rider.aggregate([
        {
          $group: {
            _id:             null,
            total:           { $sum: 1 },
            online:          { $sum: { $cond: ['$isOnline',    1, 0] } },
            suspended:       { $sum: { $cond: ['$isSuspended', 1, 0] } },
            kycPending:      { $sum: { $cond: [{ $eq: ['$isKycVerified', false] }, 1, 0] } },
            avgScore:        { $avg: '$score' },
            totalDeliveries: { $sum: '$totalDeliveries' }
          }
        }
      ])
    ]);

    return NextResponse.json({
      success: true,
      data:    {
        riders,
        stats:      statsArr[0] || { total: 0, online: 0, suspended: 0, kycPending: 0 },
        pagination: buildPaginationMeta(total, page, limit)
      },
      message: `Found ${total} riders`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/admin/riders error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch riders', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PATCH /api/admin/riders ──────────────────────────────────────────────────
export async function PATCH(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const adminRoles = ['super_admin', 'national_head', 'regional_manager'];
    if (!adminRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Insufficient permissions', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const riderId = searchParams.get('id');

    if (!riderId) {
      return NextResponse.json(
        { success: false, data: null, message: 'Rider ID is required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const body   = await request.json();
    const { action, reason } = body;

    await connectDB();

    const rider = await Rider.findById(riderId)
      .populate('userId', '_id name phone')
      .lean();

    if (!rider) {
      return NextResponse.json(
        { success: false, data: null, message: 'Rider not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // ── Apply action ──────────────────────────────────────────────────────────
    let updates      = {};
    let notifTitle   = '';
    let notifMessage = '';

    switch (action) {

      case 'suspend':
        updates = {
          isSuspended:  true,
          isOnline:     false,
          isAvailable:  false
        };
        notifTitle   = '⚠️ Account Suspended';
        notifMessage = `Your rider account has been suspended. Reason: ${reason || 'Policy violation'}`;

        // Apply score penalty for suspension
        await updateRiderScore(
          riderId,
          'fraud_detected',
          null,
          reason || 'Admin suspension'
        );
        break;

      case 'unsuspend':
        updates      = { isSuspended: false };
        notifTitle   = '✅ Account Reinstated';
        notifMessage = 'Your rider account has been reinstated. You can now go online and accept orders.';
        break;

      case 'verify_kyc':
        updates      = { isKycVerified: true };
        notifTitle   = '✅ KYC Verified!';
        notifMessage = 'Your KYC verification is complete. You can now go online and accept orders.';
        break;

      default:
        return NextResponse.json(
          { success: false, data: null, message: `Unknown action: ${action}`, error: 'INVALID_ACTION' },
          { status: 400 }
        );
    }

    // Apply the update
    await Rider.findByIdAndUpdate(riderId, { $set: updates });

    // ── Notify rider ──────────────────────────────────────────────────────────
    if (notifTitle && rider.userId?._id) {
      try {
        await Notification.create({
          userId:  rider.userId._id,
          title:   notifTitle,
          message: notifMessage,
          type:    'system',
          data:    { riderId }
        });
      } catch (notifErr) {
        console.warn('Notification create failed:', notifErr.message);
      }
    }

    // ── Clean up Redis for suspended riders ───────────────────────────────────
    if (action === 'suspend') {
      try {
        const redis = await getRedis();
        if (redis) {
          await Promise.all([
            redis.srem('rider:online',    riderId),
            redis.srem('rider:available', riderId),
            redis.del(`rider:location:${riderId}`)
          ]);
        }
      } catch (redisErr) {
        console.warn('Redis cleanup failed:', redisErr.message);
      }
    }

    return NextResponse.json({
      success: true,
      data:    null,
      message: `Rider ${action} successful`,
      error:   null
    });

  } catch (error) {
    console.error('PATCH /api/admin/riders error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update rider', error: error.message },
      { status: 500 }
    );
  }
}