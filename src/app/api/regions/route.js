/**
 * GET  /api/regions - List all regions
 * POST /api/regions - Create new region (admin only)
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import Region from '../../../lib/db/models/Region.js';
import { requireAuth } from '../../../lib/middleware/rbac.js';
import { getRedis } from '../../../lib/db/redis.js';
import { parsePagination, buildPaginationMeta } from '../../../lib/helpers.js';

// ─── GET /api/regions ─────────────────────────────────────────────────────────
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const city    = searchParams.get('city');
    const zone    = searchParams.get('zone');
    const isActive = searchParams.get('isActive');

    // ── Try Redis cache ───────────────────────────────────────────────────
    const cacheKey = `regions:${city || 'all'}:${zone || 'all'}`;

    try {
      const redis = await getRedis();
      if (redis && page === 1) {
        const cached = await redis.get(cacheKey);
        if (cached) {
          return NextResponse.json({
            success: true,
            data:    JSON.parse(cached),
            message: 'Regions fetched',
            error:   null,
            cached:  true
          });
        }
      }
    } catch {}

    await connectDB();

    // Build filter
    const filter = {};
    if (city)    filter.city    = { $regex: city, $options: 'i' };
    if (zone)    filter.zone    = zone;
    if (isActive !== null && isActive !== '') {
      filter.isActive = isActive === 'true';
    }

    const [regions, total] = await Promise.all([
      Region.find(filter)
        .populate('managerId', 'name phone email')
        .sort({ city: 1, name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Region.countDocuments(filter)
    ]);

    const responseData = {
      regions,
      pagination: buildPaginationMeta(total, page, limit)
    };

    // Cache for 10 minutes
    try {
      const redis = await getRedis();
      if (redis && page === 1) {
        await redis.setex(cacheKey, 600, JSON.stringify(responseData));
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    responseData,
      message: `Found ${total} regions`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/regions error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch regions', error: error.message },
      { status: 500 }
    );
  }
}

// ─── POST /api/regions ────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const adminRoles = ['super_admin', 'national_head', 'zonal_head'];
    if (!adminRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Insufficient permissions', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, city, state, zone, country, managerId, coordinates, radiusKm } = body;

    // Validate required fields
    if (!name || !city || !state || !zone) {
      return NextResponse.json(
        { success: false, data: null, message: 'Name, city, state, and zone are required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    const region = await Region.create({
      name,
      city,
      state,
      zone,
      country:   country || 'India',
      managerId: managerId || null,
      centerLocation: coordinates ? {
        type:        'Point',
        coordinates: [coordinates.lng, coordinates.lat]
      } : undefined,
      radiusKm: radiusKm || 5,
      isActive:  true
    });

    // Invalidate cache
    try {
      const redis = await getRedis();
      if (redis) {
        const keys = await redis.keys('regions:*');
        if (keys.length > 0) await redis.del(...keys);
      }
    } catch {}

    return NextResponse.json(
      { success: true, data: region, message: 'Region created successfully', error: null },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST /api/regions error:', error);

    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, data: null, message: 'Region with this name already exists', error: 'DUPLICATE' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, data: null, message: 'Failed to create region', error: error.message },
      { status: 500 }
    );
  }
}