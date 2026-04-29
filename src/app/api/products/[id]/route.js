/**
 * GET    /api/products/[id] - Get single product
 * PUT    /api/products/[id] - Update product
 * DELETE /api/products/[id] - Delete product
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Product from '../../../../lib/db/models/Product.js';
import Store from '../../../../lib/db/models/Store.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';

// ─── GET /api/products/[id] ───────────────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    await connectDB();

    const product = await Product.findById(id)
      .populate('storeId', 'name category isOpen deliveryFee')
      .lean();

    if (!product) {
      return NextResponse.json(
        { success: false, data: null, message: 'Product not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data:    product,
      message: 'Product fetched successfully',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/products/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch product', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PUT /api/products/[id] ───────────────────────────────────────────────────
export async function PUT(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    await connectDB();

    // Get product with store info for ownership check
    const product = await Product.findById(id)
      .populate('storeId', 'ownerId')
      .lean();

    if (!product) {
      return NextResponse.json(
        { success: false, data: null, message: 'Product not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const isOwner = product.storeId?.ownerId?.toString() === authUser.userId;
    const isAdmin = authUser.role === 'super_admin';

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'You can only update your own products', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();

    const allowedFields = [
      'name', 'description', 'category',
      'price', 'mrp', 'weightKg', 'dimensions',
      'stockQty', 'minStockAlert',
      'isVeg', 'isAvailable', 'isFeatured',
      'imageEmoji', 'imageUrl', 'sortOrder'
    ];

    const updates = {};
    allowedFields.forEach(field => {
      if (body[field] !== undefined) {
        // Convert numeric fields
        if (['price','mrp','weightKg','stockQty','minStockAlert','sortOrder'].includes(field)) {
          updates[field] = Number(body[field]);
        } else {
          updates[field] = body[field];
        }
      }
    });

    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    // Invalidate product cache
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.del(`store:${product.storeId._id}:products`);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    updatedProduct,
      message: 'Product updated successfully',
      error:   null
    });

  } catch (error) {
    console.error('PUT /api/products/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update product', error: error.message },
      { status: 500 }
    );
  }
}

// ─── DELETE /api/products/[id] ────────────────────────────────────────────────
export async function DELETE(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    await connectDB();

    const product = await Product.findById(id)
      .populate('storeId', 'ownerId')
      .lean();

    if (!product) {
      return NextResponse.json(
        { success: false, data: null, message: 'Product not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const isOwner = product.storeId?.ownerId?.toString() === authUser.userId;
    const isAdmin = authUser.role === 'super_admin';

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // Soft delete - mark unavailable
    await Product.findByIdAndUpdate(id, {
      isAvailable: false,
      stockQty:    0
    });

    // Invalidate cache
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.del(`store:${product.storeId._id}:products`);
      }
    } catch {}

    return NextResponse.json({
      success: true,
      data:    null,
      message: 'Product removed successfully',
      error:   null
    });

  } catch (error) {
    console.error('DELETE /api/products/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to delete product', error: error.message },
      { status: 500 }
    );
  }
}