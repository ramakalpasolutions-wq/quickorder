/**
 * GET  /api/stores - List stores with filters, geo-search, caching
 * POST /api/stores - Create new store
 *
 * Fixes:
 * 1. Import Region model explicitly so populate() works
 * 2. Replace $nearSphere (unsupported on M0 Atlas) with $geoWithin + manual distance sort
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import Store from '../../../lib/db/models/Store.js';

// ── Must import Region so Mongoose registers the schema before populate() ──
import '../../../lib/db/models/Region.js';

import { requireAuth } from '../../../lib/middleware/rbac.js';
import { getRedis } from '../../../lib/db/redis.js';
import {
  parsePagination,
  buildPaginationMeta,
  generateSlug
} from '../../../lib/helpers.js';

// ─── Haversine distance (km) between two [lng, lat] coordinate pairs ──────────
function haversineKm(lat1, lng1, lat2, lng2) {
  const R    = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── GET /api/stores ──────────────────────────────────────────────────────────
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    // ── Query params ────────────────────────────────────────────────────────
    const category = searchParams.get('category');
    const city     = searchParams.get('city');
    const regionId = searchParams.get('regionId');
    const featured = searchParams.get('featured');
    const isOpen   = searchParams.get('isOpen');
    const approved = searchParams.get('approved');
    const search   = searchParams.get('search');
    const sortBy   = searchParams.get('sortBy') || 'rating';

    // Geo params — only used if BOTH lat and lng are valid numbers
    const rawLat   = parseFloat(searchParams.get('lat') || '');
    const rawLng   = parseFloat(searchParams.get('lng') || '');
    const radiusKm = parseFloat(searchParams.get('radius') || '10');
    const hasGeo   = !isNaN(rawLat) && !isNaN(rawLng) && rawLat !== 0 && rawLng !== 0;

    // ── Try Redis cache (skip for geo requests — they're dynamic) ───────────
    const cacheKey = `stores:${regionId || 'all'}:${category || 'all'}:${page}:${sortBy}`;

    if (!hasGeo && page === 1) {
      try {
        const redis = await getRedis();
        if (redis) {
          const cached = await redis.get(cacheKey);
          if (cached) {
            return NextResponse.json({
              success: true,
              data:    JSON.parse(cached),
              message: 'Stores fetched',
              error:   null,
              cached:  true
            });
          }
        }
      } catch { /* cache miss — continue */ }
    }

    await connectDB();

    // ── Build MongoDB filter ────────────────────────────────────────────────
    const filter = {
      isActive:   true,
      isApproved: true
    };

    if (category)          filter.category   = category;
    if (city)              filter.city        = { $regex: city, $options: 'i' };
    if (regionId)          filter.regionId    = regionId;
    if (featured === 'true') filter.isFeatured = true;
    if (isOpen   === 'true') filter.isOpen     = true;

    // Admin viewing pending stores
    if (approved === 'false') {
      delete filter.isApproved;
      filter.isApproved = false;
    }

    if (search) {
      filter.$or = [
        { name:        { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags:        { $elemMatch: { $regex: search, $options: 'i' } } }
      ];
    }

    // ── Build sort options ──────────────────────────────────────────────────
    let sortOptions = {};
    switch (sortBy) {
      case 'rating':      sortOptions = { isFeatured: -1, rating: -1 };  break;
      case 'deliveryFee': sortOptions = { deliveryFee: 1 };              break;
      case 'prepTime':    sortOptions = { avgPrepTime: 1 };              break;
      case 'popular':     sortOptions = { totalOrders: -1 };             break;
      case 'newest':      sortOptions = { createdAt: -1 };               break;
      default:            sortOptions = { isFeatured: -1, rating: -1 };
    }

    let stores = [];
    let total  = 0;

    if (hasGeo) {
      // ── Geo search: use $geoWithin (supported on ALL Atlas tiers) ─────────
      // $geoWithin does NOT require a special index and works on M0 free tier.
      // $nearSphere requires sorting which conflicts with countDocuments on M0.
      const geoFilter = {
        ...filter,
        location: {
          $geoWithin: {
            $centerSphere: [
              [rawLng, rawLat],   // [longitude, latitude]
              radiusKm / 6378.1   // radius in radians (km / Earth radius km)
            ]
          }
        }
      };

      // Fetch all matching stores (no skip/limit yet — we sort by distance)
      const allGeoStores = await Store.find(geoFilter)
        .select('-bankDetails -__v')
        .populate('regionId', 'name city')
        .lean();

      // Compute distance for each store and sort nearest-first
      const withDistance = allGeoStores
        .map(store => {
          const coords = store.location?.coordinates; // [lng, lat]
          const distKm = coords
            ? haversineKm(rawLat, rawLng, coords[1], coords[0])
            : 9999;
          return { ...store, _distanceKm: distKm };
        })
        .filter(s => s._distanceKm <= radiusKm)
        .sort((a, b) => a._distanceKm - b._distanceKm);

      total  = withDistance.length;
      stores = withDistance.slice(skip, skip + limit);

    } else {
      // ── Standard query (no geo) ────────────────────────────────────────────
      [stores, total] = await Promise.all([
        Store.find(filter)
          .select('-bankDetails -__v')
          .populate('regionId', 'name city')
          .sort(sortOptions)
          .skip(skip)
          .limit(limit)
          .lean(),
        Store.countDocuments(filter)
      ]);
    }

    const responseData = {
      stores,
      pagination: buildPaginationMeta(total, page, limit)
    };

    // ── Cache non-geo results for 5 minutes ─────────────────────────────────
    if (!hasGeo && page === 1) {
      try {
        const redis = await getRedis();
        if (redis) {
          await redis.setex(cacheKey, 300, JSON.stringify(responseData));
        }
      } catch { /* cache write failure — ignore */ }
    }

    return NextResponse.json({
      success: true,
      data:    responseData,
      message: `Found ${total} stores`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/stores error:', error);
    return NextResponse.json(
      {
        success: false,
        data:    null,
        message: 'Failed to fetch stores',
        error:   error.message
      },
      { status: 500 }
    );
  }
}

// ─── POST /api/stores ─────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const allowedRoles = ['store_owner', 'super_admin', 'regional_manager'];
    if (!allowedRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'You do not have permission to create stores', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      name, category, description, phone, email,
      address, city, regionId, lat, lng,
      deliveryFee, minOrderAmount, avgPrepTime,
      workingHours, tags, bankDetails, commissionRate
    } = body;

    if (!name || !category || !phone || !address || !regionId) {
      return NextResponse.json(
        { success: false, data: null, message: 'Name, category, phone, address, and region are required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const validCategories = ['food', 'grocery', 'pharmacy', 'courier'];
    if (!validCategories.includes(category)) {
      return NextResponse.json(
        { success: false, data: null, message: `Category must be one of: ${validCategories.join(', ')}`, error: 'INVALID_CATEGORY' },
        { status: 400 }
      );
    }

    await connectDB();

    // Generate unique slug
    let slug = generateSlug(name);
    const existingSlug = await Store.findOne({ slug });
    if (existingSlug) slug = `${slug}-${Date.now().toString(36)}`;

    const defaultCommissions = { food: 20, grocery: 15, pharmacy: 12, courier: 18 };

    const store = await Store.create({
      ownerId:        authUser.userId,
      regionId,
      name:           name.trim(),
      slug,
      category,
      description:    description    || '',
      phone,
      email:          email          || '',
      address,
      city:           city           || '',
      location:       lat && lng ? { type: 'Point', coordinates: [lng, lat] } : undefined,
      deliveryFee:    deliveryFee    || 25,
      minOrderAmount: minOrderAmount || 0,
      avgPrepTime:    avgPrepTime    || 20,
      commissionRate: commissionRate || defaultCommissions[category],
      workingHours:   workingHours   || undefined,
      tags:           tags           || [],
      bankDetails:    bankDetails    || undefined,
      isOpen:         false,
      isActive:       true,
      isApproved:     authUser.role === 'super_admin',
      isFeatured:     false
    });

    // Invalidate stores cache
    try {
      const redis = await getRedis();
      if (redis) {
        const keys = await redis.keys('stores:*');
        if (keys.length > 0) await redis.del(...keys);
      }
    } catch { /* ignore */ }

    return NextResponse.json(
      {
        success: true,
        data:    store,
        message: authUser.role === 'super_admin'
          ? 'Store created and approved!'
          : 'Store submitted for review. You will be notified once approved.',
        error: null
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST /api/stores error:', error);

    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, data: null, message: 'A store with this slug already exists', error: 'DUPLICATE' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, data: null, message: 'Failed to create store', error: error.message },
      { status: 500 }
    );
  }
}