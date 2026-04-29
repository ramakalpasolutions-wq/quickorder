/**
 * GET   /api/admin/stores  - List stores with admin filters
 * PATCH /api/admin/stores  - Approve/reject/suspend store
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Store from '../../../../lib/db/models/Store.js';
import Notification from '../../../../lib/db/models/Notification.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';
import { parsePagination, buildPaginationMeta } from '../../../../lib/helpers.js';

export async function GET(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const adminRoles = ['super_admin','national_head','zonal_head','regional_manager','area_manager'];
    if (!adminRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Admin access required', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const category   = searchParams.get('category');
    const isApproved = searchParams.get('isApproved');
    const isActive   = searchParams.get('isActive');
    const regionId   = searchParams.get('regionId');
    const search     = searchParams.get('search');

    await connectDB();

    const filter = {};
    if (category)            filter.category   = category;
    if (regionId)            filter.regionId   = regionId;
    if (isApproved !== null && isApproved !== '') {
      filter.isApproved = isApproved === 'true';
    }
    if (isActive !== null && isActive !== '') {
      filter.isActive = isActive === 'true';
    }
    if (search) {
      filter.$or = [
        { name:  { $regex: search, $options: 'i' } },
        { city:  { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const [stores, total] = await Promise.all([
      Store.find(filter)
        .select('-bankDetails')
        .populate('ownerId',  'name phone email')
        .populate('regionId', 'name city')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Store.countDocuments(filter)
    ]);

    const [totalApproved, totalPending] = await Promise.all([
      Store.countDocuments({ isApproved: true,  isActive: true }),
      Store.countDocuments({ isApproved: false, isActive: true })
    ]);

    return NextResponse.json({
      success: true,
      data:    {
        stores,
        summary: { totalApproved, totalPending },
        pagination: buildPaginationMeta(total, page, limit)
      },
      message: `Found ${total} stores`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/admin/stores error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch stores', error: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const adminRoles = ['super_admin','national_head','regional_manager'];
    if (!adminRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Insufficient permissions', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('id');
    const body    = await request.json();
    const { action } = body;

    if (!storeId) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store ID required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    const store = await Store.findById(storeId).populate('ownerId', '_id').lean();
    if (!store) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    let updates = {};
    let notifTitle = '';
    let notifMsg   = '';

    switch (action) {
      case 'approve':
        updates    = { isApproved: true, isActive: true };
        notifTitle = '🎉 Store Approved!';
        notifMsg   = `Your store "${store.name}" has been approved! You can now start receiving orders.`;
        break;
      case 'reject':
        updates    = { isApproved: false, isActive: false };
        notifTitle = '❌ Store Not Approved';
        notifMsg   = `Your store "${store.name}" was not approved. Contact support for details.`;
        break;
      case 'suspend':
        updates    = { isActive: false, isOpen: false };
        notifTitle = '⚠️ Store Suspended';
        notifMsg   = `Your store "${store.name}" has been temporarily suspended.`;
        break;
      case 'unsuspend':
        updates    = { isActive: true };
        notifTitle = '✅ Store Reinstated';
        notifMsg   = `Your store "${store.name}" has been reinstated.`;
        break;
      case 'feature':
        updates    = { isFeatured: true };
        break;
      case 'unfeature':
        updates    = { isFeatured: false };
        break;
      default:
        return NextResponse.json(
          { success: false, data: null, message: `Unknown action: ${action}`, error: 'INVALID_ACTION' },
          { status: 400 }
        );
    }

    const updatedStore = await Store.findByIdAndUpdate(
      storeId,
      { $set: updates },
      { new: true }
    ).lean();

    // Notify store owner
    if (notifTitle && store.ownerId) {
      try {
        await Notification.create({
          userId:  store.ownerId._id,
          title:   notifTitle,
          message: notifMsg,
          type:    'system',
          data:    { storeId }
        });
      } catch {}
    }

    // Invalidate cache
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.del(`store:${storeId}`);
        const keys = await redis.keys('stores:*');
        if (keys.length > 0) await redis.del(...keys);
        await redis.del('admin:dashboard');
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    updatedStore,
      message: `Store ${action} successful`,
      error:   null
    });

  } catch (error) {
    console.error('PATCH /api/admin/stores error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update store', error: error.message },
      { status: 500 }
    );
  }
}