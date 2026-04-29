/**
 * GET /api/stores/[id]/products - Get all products for a store
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/db/mongoose.js';
import Product from '../../../../../lib/db/models/Product.js';
import Store from '../../../../../lib/db/models/Store.js';
import { getRedis } from '../../../../../lib/db/redis.js';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);

    const category   = searchParams.get('category');
    const available  = searchParams.get('available');
    const featured   = searchParams.get('featured');
    const search     = searchParams.get('search');

    // ── Try Redis cache ───────────────────────────────────────────────────
    const cacheKey = `store:${id}:products`;

    if (!category && !search) {
      try {
        const redis = await getRedis();
        if (redis) {
          const cached = await redis.get(cacheKey);
          if (cached) {
            return NextResponse.json({
              success: true,
              data:    JSON.parse(cached),
              message: 'Products fetched',
              error:   null,
              cached:  true
            });
          }
        }
      } catch {}
    }

    await connectDB();

    // Verify store exists
    const store = await Store.findOne({
      _id:      id,
      isActive: true
    }).select('name category isOpen').lean();

    if (!store) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Build product filter
    const filter = { storeId: id };

    if (category)          filter.category    = category;
    if (available === 'true')  filter.isAvailable = true;
    if (available === 'false') filter.isAvailable = false;
    if (featured  === 'true')  filter.isFeatured  = true;

    if (search) {
      filter.$or = [
        { name:        { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category:    { $regex: search, $options: 'i' } }
      ];
    }

    const products = await Product.find(filter)
      .sort({ sortOrder: 1, isFeatured: -1, totalSold: -1 })
      .lean();

    // Group by category for easy rendering
    const grouped = products.reduce((acc, product) => {
      const cat = product.category || 'Other';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(product);
      return acc;
    }, {});

    const responseData = {
      store,
      products,
      grouped,
      total:      products.length,
      categories: Object.keys(grouped)
    };

    // Cache for 2 minutes
    if (!category && !search) {
      try {
        const redis = await getRedis();
        if (redis) {
          await redis.setex(cacheKey, 120, JSON.stringify(responseData));
        }
      } catch {}
    }

    return NextResponse.json({
      success: true,
      data:    responseData,
      message: `Found ${products.length} products`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/stores/[id]/products error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch products', error: error.message },
      { status: 500 }
    );
  }
}