/**
 * GET /api/search
 * Full-text search across stores and products
 * Returns mixed results with category and relevance
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import Store from '../../../lib/db/models/Store.js';
import Product from '../../../lib/db/models/Product.js';
import { getRedis } from '../../../lib/db/redis.js';
import { rateLimitSearch, rateLimitResponse, getClientIP } from '../../../lib/middleware/rateLimit.js';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const query    = searchParams.get('q')        || '';
    const category = searchParams.get('category') || '';
    const city     = searchParams.get('city')     || '';
    const lat      = parseFloat(searchParams.get('lat')  || '12.9716');
    const lng      = parseFloat(searchParams.get('lng')  || '77.5946');
    const limit    = Math.min(20, parseInt(searchParams.get('limit') || '10'));

    // Require at least 2 characters
    if (query.trim().length < 2) {
      return NextResponse.json({
        success: true,
        data:    { stores: [], products: [], total: 0 },
        message: 'Query too short',
        error:   null
      });
    }

    // ── Rate limiting ─────────────────────────────────────────────────────
    const ip         = getClientIP(request);
    const rateResult = await rateLimitSearch(ip);

    if (!rateResult.allowed) {
      return rateLimitResponse(rateResult.resetIn);
    }

    // ── Check Redis cache ─────────────────────────────────────────────────
    const cacheKey = `search:${query.toLowerCase()}:${category}`;

    try {
      const redis = await getRedis();
      if (redis) {
        const cached = await redis.get(cacheKey);
        if (cached) {
          return NextResponse.json({
            success: true,
            data:    JSON.parse(cached),
            message: 'Search results',
            error:   null,
            cached:  true
          });
        }
      }
    } catch {
      // Cache miss - continue to DB query
    }

    // ── Connect to database ───────────────────────────────────────────────
    await connectDB();

    // Build base query filter
    const storeFilter = {
      isActive:   true,
      isApproved: true
    };

    if (category) storeFilter.category = category;
    if (city)     storeFilter.city     = { $regex: city, $options: 'i' };

    // ── Search stores ─────────────────────────────────────────────────────
    const storeTextFilter = {
      ...storeFilter,
      $or: [
        { name:        { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { tags:        { $regex: query, $options: 'i' } },
        { category:    { $regex: query, $options: 'i' } }
      ]
    };

    const stores = await Store.find(storeTextFilter)
      .select('name slug category description imageUrl rating totalRatings deliveryFee avgPrepTime minOrderAmount isOpen isFeatured tags location city')
      .sort({ isFeatured: -1, rating: -1 })
      .limit(limit)
      .lean();

    // ── Search products ───────────────────────────────────────────────────
    const productFilter = {
      isAvailable: true,
      $or: [
        { name:        { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { category:    { $regex: query, $options: 'i' } }
      ]
    };

    const products = await Product.find(productFilter)
      .select('name description category imageEmoji price mrp weightKg isVeg isFeatured storeId totalSold')
      .populate('storeId', 'name category isOpen deliveryFee')
      .sort({ totalSold: -1, isFeatured: -1 })
      .limit(limit)
      .lean();

    // ── Filter products from open stores only ─────────────────────────────
    const openProducts = products.filter(p => p.storeId?.isOpen);

    // ── Prepare results ───────────────────────────────────────────────────
    const results = {
      query,
      stores:   stores,
      products: openProducts,
      total:    stores.length + openProducts.length,
      counts: {
        stores:   stores.length,
        products: openProducts.length
      }
    };

    // ── Cache results for 2 minutes ───────────────────────────────────────
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.setex(cacheKey, 120, JSON.stringify(results));
      }
    } catch {
      // Cache write failure - ignore
    }

    return NextResponse.json({
      success: true,
      data:    results,
      message: results.total > 0 ? `Found ${results.total} results` : 'No results found',
      error:   null
    });

  } catch (error) {
    console.error('search error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Search failed', error: error.message },
      { status: 500 }
    );
  }
}