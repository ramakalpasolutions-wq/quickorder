/**
 * GET  /api/riders - List riders with filters
 * POST /api/riders - Register as a rider
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import Rider from '../../../lib/db/models/Rider.js';
import User from '../../../lib/db/models/User.js';
import { requireAuth } from '../../../lib/middleware/rbac.js';
import { getRedis } from '../../../lib/db/redis.js';
import { parsePagination, buildPaginationMeta } from '../../../lib/helpers.js';

// ─── GET /api/riders ──────────────────────────────────────────────────────────
export async function GET(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    // Only admins and managers can list all riders
    const adminRoles = ['super_admin','national_head','zonal_head',
                        'regional_manager','area_manager'];
    if (!adminRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Admin access required', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const regionId    = searchParams.get('regionId');
    const vehicleType = searchParams.get('vehicleType');
    const isOnline    = searchParams.get('isOnline');
    const isSuspended = searchParams.get('isSuspended');
    const isKyc       = searchParams.get('isKycVerified');
    const search      = searchParams.get('search');
    const minScore    = searchParams.get('minScore');
    const maxScore    = searchParams.get('maxScore');

    await connectDB();

    // ── Build filter ──────────────────────────────────────────────────────
    const filter = {};

    if (regionId)    filter.regionId    = regionId;
    if (vehicleType) filter.vehicleType = vehicleType;

    if (isOnline !== null && isOnline !== '') {
      filter.isOnline = isOnline === 'true';
    }
    if (isSuspended !== null && isSuspended !== '') {
      filter.isSuspended = isSuspended === 'true';
    }
    if (isKyc !== null && isKyc !== '') {
      filter.isKycVerified = isKyc === 'true';
    }
    if (minScore || maxScore) {
      filter.score = {};
      if (minScore) filter.score.$gte = Number(minScore);
      if (maxScore) filter.score.$lte = Number(maxScore);
    }

    // Search by name or phone via populated user
    let userIds = null;
    if (search) {
      const matchingUsers = await User.find({
        role: 'rider',
        $or: [
          { name:  { $regex: search, $options: 'i' } },
          { phone: { $regex: search, $options: 'i' } }
        ]
      }).select('_id').lean();

      userIds = matchingUsers.map(u => u._id);
      filter.userId = { $in: userIds };
    }

    const [riders, total] = await Promise.all([
      Rider.find(filter)
        .populate('userId',   'name phone email avatarUrl isActive lastLoginAt')
        .populate('regionId', 'name city')
        .sort({ score: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Rider.countDocuments(filter)
    ]);

    // ── Get online count from Redis ───────────────────────────────────────
    let onlineCount = 0;
    try {
      const redis = await getRedis();
      if (redis) {
        onlineCount = await redis.scard('rider:online');
      }
    } catch {}

    // ── Summary stats ─────────────────────────────────────────────────────
    const [stats] = await Rider.aggregate([
      { $match: filter },
      {
        $group: {
          _id:            null,
          totalRiders:    { $sum: 1 },
          onlineRiders:   { $sum: { $cond: ['$isOnline', 1, 0] } },
          suspendedRiders:{ $sum: { $cond: ['$isSuspended', 1, 0] } },
          avgScore:       { $avg: '$score' },
          totalDeliveries:{ $sum: '$totalDeliveries' }
        }
      }
    ]);

    return NextResponse.json({
      success: true,
      data:    {
        riders,
        stats:      stats || { totalRiders: 0, onlineRiders: onlineCount },
        pagination: buildPaginationMeta(total, page, limit)
      },
      message: `Found ${total} riders`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/riders error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch riders', error: error.message },
      { status: 500 }
    );
  }
}

// ─── POST /api/riders ─────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    // Only rider role users can register as riders
    if (!['rider', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Only users with rider role can register as riders', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();

    const {
      vehicleType, vehicleNumber, vehicleModel,
      licenseNumber, licenseExpiry,
      aadharNumber, regionId, bankDetails
    } = body;

    // Validate required
    if (!vehicleType) {
      return NextResponse.json(
        { success: false, data: null, message: 'Vehicle type is required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const validVehicles = ['bicycle','scooty','bike','three_wheeler','four_wheeler'];
    if (!validVehicles.includes(vehicleType)) {
      return NextResponse.json(
        { success: false, data: null, message: `Vehicle type must be one of: ${validVehicles.join(', ')}`, error: 'INVALID_VEHICLE' },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if rider profile already exists
    const existing = await Rider.findOne({ userId: authUser.userId });
    if (existing) {
      return NextResponse.json(
        { success: false, data: null, message: 'Rider profile already exists', error: 'ALREADY_REGISTERED' },
        { status: 400 }
      );
    }

    const rider = await Rider.create({
      userId:        authUser.userId,
      regionId:      regionId || null,
      vehicleType,
      vehicleNumber: vehicleNumber || null,
      vehicleModel:  vehicleModel  || null,
      licenseNumber: licenseNumber || null,
      licenseExpiry: licenseExpiry ? new Date(licenseExpiry) : null,
      aadharNumber:  aadharNumber  || null,
      bankDetails:   bankDetails   || undefined,
      isOnline:      false,
      isAvailable:   true,
      isKycVerified: false,
      isSuspended:   false,
      score:         100
    });

    return NextResponse.json(
      {
        success: true,
        data:    rider,
        message: 'Rider profile created! KYC verification pending.',
        error:   null
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST /api/riders error:', error);

    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, data: null, message: 'Rider profile already exists', error: 'DUPLICATE' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, data: null, message: 'Failed to create rider profile', error: error.message },
      { status: 500 }
    );
  }
}