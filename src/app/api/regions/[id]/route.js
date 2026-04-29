/**
 * GET    /api/regions/[id] - Get region by ID
 * PUT    /api/regions/[id] - Update region
 * DELETE /api/regions/[id] - Delete region
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Region from '../../../../lib/db/models/Region.js';
import Store from '../../../../lib/db/models/Store.js';
import Rider from '../../../../lib/db/models/Rider.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';

// ─── GET /api/regions/[id] ────────────────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    await connectDB();

    const region = await Region.findById(id)
      .populate('managerId', 'name phone email role')
      .lean();

    if (!region) {
      return NextResponse.json(
        { success: false, data: null, message: 'Region not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Get additional stats
    const [storeCount, riderCount] = await Promise.all([
      Store.countDocuments({ regionId: id, isActive: true }),
      Rider.countDocuments({ regionId: id })
    ]);

    return NextResponse.json({
      success: true,
      data:    {
        ...region,
        stats: { storeCount, riderCount }
      },
      message: 'Region fetched successfully',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/regions/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch region', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PUT /api/regions/[id] ────────────────────────────────────────────────────
export async function PUT(request, { params }) {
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

    const { id }  = await params;
    const body    = await request.json();

    const allowedFields = ['name','city','state','zone','country','managerId',
                           'radiusKm','isActive','totalStores','totalRiders'];
    const updates = {};

    allowedFields.forEach(field => {
      if (body[field] !== undefined) updates[field] = body[field];
    });

    // Handle coordinates update
    if (body.coordinates) {
      updates.centerLocation = {
        type:        'Point',
        coordinates: [body.coordinates.lng, body.coordinates.lat]
      };
    }

    await connectDB();

    const region = await Region.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('managerId', 'name phone').lean();

    if (!region) {
      return NextResponse.json(
        { success: false, data: null, message: 'Region not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Invalidate cache
    try {
      const redis = await getRedis();
      if (redis) {
        const keys = await redis.keys('regions:*');
        if (keys.length > 0) await redis.del(...keys);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    region,
      message: 'Region updated successfully',
      error:   null
    });

  } catch (error) {
    console.error('PUT /api/regions/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update region', error: error.message },
      { status: 500 }
    );
  }
}

// ─── DELETE /api/regions/[id] ─────────────────────────────────────────────────
export async function DELETE(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    if (authUser.role !== 'super_admin') {
      return NextResponse.json(
        { success: false, data: null, message: 'Only super admin can delete regions', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { id } = await params;

    await connectDB();

    // Check if region has active stores
    const storeCount = await Store.countDocuments({ regionId: id, isActive: true });

    if (storeCount > 0) {
      return NextResponse.json(
        {
          success: false,
          data:    { storeCount },
          message: `Cannot delete region with ${storeCount} active stores. Reassign stores first.`,
          error:   'HAS_STORES'
        },
        { status: 400 }
      );
    }

    // Soft delete
    const region = await Region.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    ).lean();

    if (!region) {
      return NextResponse.json(
        { success: false, data: null, message: 'Region not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Invalidate cache
    try {
      const redis = await getRedis();
      if (redis) {
        const keys = await redis.keys('regions:*');
        if (keys.length > 0) await redis.del(...keys);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    null,
      message: 'Region deactivated successfully',
      error:   null
    });

  } catch (error) {
    console.error('DELETE /api/regions/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to delete region', error: error.message },
      { status: 500 }
    );
  }
}