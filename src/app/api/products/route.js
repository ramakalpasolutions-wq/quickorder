/**
 * GET  /api/products - List products with filters
 * POST /api/products - Create product (store_owner, admin)
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import Product from '../../../lib/db/models/Product.js';
import Store from '../../../lib/db/models/Store.js';
import { requireAuth } from '../../../lib/middleware/rbac.js';
import { getRedis } from '../../../lib/db/redis.js';
import { parsePagination, buildPaginationMeta } from '../../../lib/helpers.js';

// ─── GET /api/products ────────────────────────────────────────────────────────
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const storeId    = searchParams.get('storeId');
    const category   = searchParams.get('category');
    const available  = searchParams.get('available');
    const featured   = searchParams.get('featured');
    const isVeg      = searchParams.get('isVeg');
    const search     = searchParams.get('search');
    const minPrice   = searchParams.get('minPrice');
    const maxPrice   = searchParams.get('maxPrice');
    const sortBy     = searchParams.get('sortBy') || 'sortOrder';

    await connectDB();

    // Build filter
    const filter = {};

    if (storeId)            filter.storeId    = storeId;
    if (category)           filter.category   = category;
    if (available !== null && available !== '') {
      filter.isAvailable = available === 'true';
    }
    if (featured === 'true') filter.isFeatured = true;
    if (isVeg !== null && isVeg !== '')  {
      filter.isVeg = isVeg === 'true';
    }
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (search) {
      filter.$or = [
        { name:        { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category:    { $regex: search, $options: 'i' } }
      ];
    }

    // Build sort
    let sortOptions = {};
    switch (sortBy) {
      case 'price_asc':  sortOptions = { price: 1 };         break;
      case 'price_desc': sortOptions = { price: -1 };        break;
      case 'popular':    sortOptions = { totalSold: -1 };    break;
      case 'featured':   sortOptions = { isFeatured: -1 };   break;
      default:           sortOptions = { sortOrder: 1, isFeatured: -1 };
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('storeId', 'name category isOpen')
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter)
    ]);

    return NextResponse.json({
      success: true,
      data:    { products, pagination: buildPaginationMeta(total, page, limit) },
      message: `Found ${total} products`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/products error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch products', error: error.message },
      { status: 500 }
    );
  }
}

// ─── POST /api/products ───────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const allowedRoles = ['store_owner', 'super_admin'];
    if (!allowedRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store owner access required', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();

    const {
      storeId, name, description, category,
      price, mrp, weightKg, dimensions,
      stockQty, minStockAlert,
      isVeg, isAvailable, isFeatured,
      imageEmoji, imageUrl, sortOrder
    } = body;

    // Validate required fields
    if (!storeId || !name || !category || price === undefined || !weightKg) {
      return NextResponse.json(
        { success: false, data: null, message: 'storeId, name, category, price, and weightKg are required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    if (price < 0) {
      return NextResponse.json(
        { success: false, data: null, message: 'Price cannot be negative', error: 'INVALID_PRICE' },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify store ownership
    const store = await Store.findById(storeId).select('ownerId isActive').lean();

    if (!store) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    if (authUser.role !== 'super_admin' && store.ownerId.toString() !== authUser.userId) {
      return NextResponse.json(
        { success: false, data: null, message: 'You can only add products to your own store', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const product = await Product.create({
      storeId,
      name:          name.trim(),
      description:   description || '',
      category:      category.toLowerCase().trim(),
      price:         Number(price),
      mrp:           mrp ? Number(mrp) : undefined,
      weightKg:      Number(weightKg),
      dimensions:    dimensions || { lengthCm: 10, widthCm: 10, heightCm: 10 },
      stockQty:      stockQty      !== undefined ? Number(stockQty) : 0,
      minStockAlert: minStockAlert !== undefined ? Number(minStockAlert) : 5,
      isVeg:         isVeg         !== undefined ? isVeg : true,
      isAvailable:   isAvailable   !== undefined ? isAvailable : true,
      isFeatured:    isFeatured    || false,
      imageEmoji:    imageEmoji    || '📦',
      imageUrl:      imageUrl      || null,
      sortOrder:     sortOrder     || 0,
      totalSold:     0
    });

    // Invalidate product cache
    try {
      const redis = await getRedis();
      if (redis) {
        await redis.del(`store:${storeId}:products`);
      }
    } catch {}

    return NextResponse.json(
      { success: true, data: product, message: 'Product created successfully', error: null },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST /api/products error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to create product', error: error.message },
      { status: 500 }
    );
  }
}