/**
 * GET    /api/stores/[id] - Get store details
 * PUT    /api/stores/[id] - Update store
 * DELETE /api/stores/[id] - Delete store
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Store from '../../../../lib/db/models/Store.js';
import Product from '../../../../lib/db/models/Product.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';

// ─── GET /api/stores/[id] ─────────────────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    // Try cache first
    try {
      const redis = await getRedis();
      if (redis) {
        const cached = await redis.get(`store:${id}`);
        if (cached) {
          return NextResponse.json({
            success: true,
            data:    JSON.parse(cached),
            message: 'Store fetched',
            error:   null,
            cached:  true
          });
        }
      }
    } catch {}

    await connectDB();

    // Support lookup by both _id and slug
    const query = id.length === 24
      ? { _id: id }
      : { slug: id };

    const store = await Store.findOne({ ...query, isActive: true })
      .select('-bankDetails -__v')
      .populate('ownerId',  'name phone email')
      .populate('regionId', 'name city zone')
      .lean();

    if (!store) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Get product categories for this store
    const categories = await Product.distinct('category', {
      storeId:     store._id,
      isAvailable: true
    });

    const storeData = { ...store, productCategories: categories };

    // Cache for 2 minutes
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.setex(`store:${id}`, 120, JSON.stringify(storeData));
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    storeData,
      message: 'Store fetched successfully',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/stores/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch store', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PUT /api/stores/[id] ─────────────────────────────────────────────────────
export async function PUT(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    await connectDB();

    // Check ownership or admin
    const store = await Store.findById(id).select('ownerId').lean();
    if (!store) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const adminRoles = ['super_admin', 'national_head', 'regional_manager'];
    const isOwner    = store.ownerId.toString() === authUser.userId;
    const isAdmin    = adminRoles.includes(authUser.role);

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'You can only update your own store', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Fields store owner can update
    const ownerFields = [
      'name', 'description', 'phone', 'email',
      'address', 'city', 'deliveryFee', 'minOrderAmount',
      'avgPrepTime', 'workingHours', 'tags',
      'isOpen', 'bankDetails', 'imageUrl', 'coverUrl'
    ];

    // Additional fields only admin can update
    const adminFields = [
      ...ownerFields,
      'isApproved', 'isFeatured', 'isActive',
      'commissionRate', 'regionId', 'category'
    ];

    const allowedFields = isAdmin ? adminFields : ownerFields;
    const updates = {};

    allowedFields.forEach(field => {
      if (body[field] !== undefined) updates[field] = body[field];
    });

    // Handle location update
    if (body.lat && body.lng) {
      updates.location = {
        type:        'Point',
        coordinates: [body.lng, body.lat]
      };
    }

    const updatedStore = await Store.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-bankDetails -__v').lean();

    // Invalidate caches
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.del(`store:${id}`);
        const keys = await redis.keys('stores:*');
        if (keys.length > 0) await redis.del(...keys);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    updatedStore,
      message: 'Store updated successfully',
      error:   null
    });

  } catch (error) {
    console.error('PUT /api/stores/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update store', error: error.message },
      { status: 500 }
    );
  }
}

// ─── DELETE /api/stores/[id] ──────────────────────────────────────────────────
export async function DELETE(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    await connectDB();

    const store = await Store.findById(id).select('ownerId name').lean();
    if (!store) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const adminRoles = ['super_admin', 'national_head'];
    const isOwner    = store.ownerId.toString() === authUser.userId;
    const isAdmin    = adminRoles.includes(authUser.role);

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // Soft delete
    await Store.findByIdAndUpdate(id, { isActive: false, isOpen: false });

    // Also deactivate all products
    await Product.updateMany({ storeId: id }, { isAvailable: false });

    // Invalidate caches
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.del(`store:${id}`);
        await redis.del(`store:${id}:products`);
        const keys = await redis.keys('stores:*');
        if (keys.length > 0) await redis.del(...keys);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    null,
      message: 'Store deactivated successfully',
      error:   null
    });

  } catch (error) {
    console.error('DELETE /api/stores/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to delete store', error: error.message },
      { status: 500 }
    );
  }
}