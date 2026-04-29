/**
 * GET  /api/orders - List orders for current user
 * POST /api/orders - Place a new order
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import Order from '../../../lib/db/models/Order.js';
import Store from '../../../lib/db/models/Store.js';
import Product from '../../../lib/db/models/Product.js';
import User from '../../../lib/db/models/User.js';
import Notification from '../../../lib/db/models/Notification.js';
import { requireAuth } from '../../../lib/middleware/rbac.js';
import { getRedis } from '../../../lib/db/redis.js';
import {
  parsePagination,
  buildPaginationMeta,
  generateOrderNumber
} from '../../../lib/helpers.js';
import {
  assignVehicle,
  calculateOrderWeight,
  calculateOrderVolume
} from '../../../lib/vehicleAssignment.js';
import { calculateDeliveryFee, calculateETA } from '../../../lib/etaCalculator.js';

// ─── GET /api/orders ──────────────────────────────────────────────────────────
export async function GET(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const status   = searchParams.get('status');
    const storeId  = searchParams.get('storeId');
    const riderId  = searchParams.get('riderId');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo   = searchParams.get('dateTo');

    await connectDB();

    // ── Build filter based on role ────────────────────────────────────────
    const filter = {};

    switch (authUser.role) {
      case 'customer':
        // Customers see only their own orders
        filter.customerId = authUser.userId;
        break;

      case 'store_owner':
        // Store owners see orders for their stores
        if (storeId) {
          filter.storeId = storeId;
        } else {
          // Find all stores owned by this user
          const ownedStores = await Store.find({ ownerId: authUser.userId })
            .select('_id').lean();
          filter.storeId = { $in: ownedStores.map(s => s._id) };
        }
        break;

      case 'rider':
        // Riders see their assigned orders
        filter.riderId = authUser.userId;
        break;

      default:
        // Admins and support can see all orders with optional filters
        if (storeId)  filter.storeId  = storeId;
        if (riderId)  filter.riderId  = riderId;
    }

    // Apply common filters
    if (status) {
      const statuses = status.split(',').map(s => s.trim());
      filter.status  = { $in: statuses };
    }

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo)   filter.createdAt.$lte = new Date(dateTo);
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .select('-__v')
        .populate('storeId',    'name category imageUrl deliveryFee')
        .populate('customerId', 'name phone avatarUrl')
        .populate({
          path:   'riderId',
          select: 'userId vehicleType vehicleNumber score',
          populate: { path: 'userId', select: 'name phone avatarUrl' }
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter)
    ]);

    // Get counts by status for tab badges
    const statusCounts = await Order.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const counts = statusCounts.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, {});

    return NextResponse.json({
      success: true,
      data:    {
        orders,
        counts,
        pagination: buildPaginationMeta(total, page, limit)
      },
      message: `Found ${total} orders`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/orders error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch orders', error: error.message },
      { status: 500 }
    );
  }
}

// ─── POST /api/orders ─────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    // Only customers can place orders
    if (!['customer', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Only customers can place orders', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();

    const {
      storeId,
      items,           // [{ productId, qty }]
      deliveryAddress,
      paymentMethod,
      promoCode,
      promoDiscount,
      instructions
    } = body;

    // ── Validate required fields ──────────────────────────────────────────
    if (!storeId || !items?.length || !deliveryAddress || !paymentMethod) {
      return NextResponse.json(
        { success: false, data: null, message: 'storeId, items, deliveryAddress, and paymentMethod are required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    // ── Fetch store info ──────────────────────────────────────────────────
    const store = await Store.findOne({
      _id:        storeId,
      isActive:   true,
      isApproved: true
    }).lean();

    if (!store) {
      return NextResponse.json(
        { success: false, data: null, message: 'Store not found or not available', error: 'STORE_NOT_FOUND' },
        { status: 404 }
      );
    }

    if (!store.isOpen) {
      return NextResponse.json(
        { success: false, data: null, message: `${store.name} is currently closed`, error: 'STORE_CLOSED' },
        { status: 400 }
      );
    }

    // ── Validate and fetch products ───────────────────────────────────────
    const productIds    = items.map(i => i.productId);
    const productDocs   = await Product.find({
      _id:         { $in: productIds },
      storeId,
      isAvailable: true
    }).lean();

    if (productDocs.length !== productIds.length) {
      return NextResponse.json(
        { success: false, data: null, message: 'One or more products are unavailable', error: 'PRODUCTS_UNAVAILABLE' },
        { status: 400 }
      );
    }

    // Map products by ID for quick lookup
    const productMap = {};
    productDocs.forEach(p => { productMap[p._id.toString()] = p; });

    // ── Build order items with current prices ─────────────────────────────
    const orderItems = items.map(item => {
      const product = productMap[item.productId];
      const qty     = Math.max(1, Math.min(10, parseInt(item.qty) || 1));

      return {
        productId:  product._id,
        name:       product.name,
        price:      product.price,
        qty,
        weightKg:   product.weightKg,
        imageEmoji: product.imageEmoji || '📦',
        subtotal:   product.price * qty
      };
    });

    // ── Calculate totals ──────────────────────────────────────────────────
    const subtotal       = orderItems.reduce((sum, i) => sum + i.subtotal, 0);
    const totalWeightKg  = calculateOrderWeight(orderItems);
    const totalVolumeCm3 = calculateOrderVolume(orderItems.map(i => ({
      ...i,
      dimensions: productMap[i.productId.toString()]?.dimensions
    })));

    // Validate minimum order amount
    if (subtotal < store.minOrderAmount) {
      return NextResponse.json(
        {
          success: false,
          data:    { minOrderAmount: store.minOrderAmount, subtotal },
          message: `Minimum order amount is ₹${store.minOrderAmount}. Add ₹${store.minOrderAmount - subtotal} more.`,
          error:   'MIN_ORDER_AMOUNT'
        },
        { status: 400 }
      );
    }

    // ── Vehicle assignment ────────────────────────────────────────────────
    const vehicleType = assignVehicle(totalWeightKg, totalVolumeCm3, false);

    // ── Calculate delivery fee and ETA ────────────────────────────────────
    const storeCoords    = store.location?.coordinates || [77.6197, 12.9352];
    const customerCoords = [
      deliveryAddress.lng || 77.6197,
      deliveryAddress.lat || 12.9352
    ];

    // Simple straight-line distance estimate
    const distKm = Math.sqrt(
      Math.pow((customerCoords[0] - storeCoords[0]) * 111, 2) +
      Math.pow((customerCoords[1] - storeCoords[1]) * 111, 2)
    );

    const deliveryFee = store.deliveryFee || 25;
    const platformFee = 5;
    const discount    = promoDiscount || 0;
    const totalAmount = subtotal + deliveryFee + platformFee - discount;

    // ETA calculation
    const etaResult = calculateETA(
      1.5,              // avg rider to store distance
      store.avgPrepTime,
      distKm,
      vehicleType
    );

    // ── Create order in MongoDB ───────────────────────────────────────────
    const order = await Order.create({
      orderNumber:        generateOrderNumber(),
      customerId:         authUser.userId,
      storeId,
      status:             'pending',
      items:              orderItems,
      subtotal,
      deliveryFee,
      platformFee,
      discount,
      totalAmount,
      paymentMethod,
      paymentStatus:      paymentMethod === 'cod' ? 'pending' : 'pending',
      deliveryAddress: {
        fullAddress:  deliveryAddress.fullAddress,
        landmark:     deliveryAddress.landmark || '',
        city:         deliveryAddress.city     || '',
        lat:          deliveryAddress.lat,
        lng:          deliveryAddress.lng,
        instructions: instructions || ''
      },
      vehicleType,
      totalWeightKg,
      totalVolumeCm3,
      estimatedDeliveryMin: etaResult.totalMin,
      promoCode:    promoCode    || undefined,
      promoDiscount: discount,
      timeline:     { placedAt: new Date() }
    });

    // ── Update product sold counts ────────────────────────────────────────
    const bulkOps = orderItems.map(item => ({
      updateOne: {
        filter: { _id: item.productId },
        update: { $inc: { totalSold: item.qty } }
      }
    }));

    await Product.bulkWrite(bulkOps);

    // ── Update store order count ──────────────────────────────────────────
    await Store.findByIdAndUpdate(storeId, {
      $inc: { totalOrders: 1 }
    });

    // ── Push order to Redis queue for rider assignment ────────────────────
    try {
      const redis = await getRedis();
      if (redis) {
        // Cache order status for quick tracking
        await redis.setex(
          `order:status:${order._id}`,
          86400,
          order.status
        );

        // Add to vehicle-specific queue for rider assignment
        await redis.lpush(`queue:orders:${vehicleType}`, order._id.toString());

        // Publish to store channel for real-time notification
        await redis.publish(`store:${storeId}`, JSON.stringify({
          type:    'new_order',
          orderId: order._id.toString(),
          order:   { orderNumber: order.orderNumber, totalAmount, itemCount: orderItems.length }
        }));
      }
    } catch (redisError) {
      // Redis failure should not block order creation
      console.warn('Redis queue push failed:', redisError.message);
    }

    // ── Create notification for store ─────────────────────────────────────
    try {
      const storeOwner = await User.findOne({
        _id:  store.ownerId,
        role: 'store_owner'
      }).select('_id').lean();

      if (storeOwner) {
        await Notification.create({
          userId:  storeOwner._id,
          title:   '🔔 New Order!',
          message: `New order #${order.orderNumber} - ₹${totalAmount}`,
          type:    'order',
          data:    { orderId: order._id }
        });
      }
    } catch {}

    // ── Return created order ──────────────────────────────────────────────
    const populatedOrder = await Order.findById(order._id)
      .populate('storeId',    'name category deliveryFee')
      .populate('customerId', 'name phone')
      .lean();

    return NextResponse.json(
      {
        success: true,
        data:    {
          order: populatedOrder,
          eta:   etaResult
        },
        message: `Order #${order.orderNumber} placed successfully!`,
        error:   null
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST /api/orders error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to place order', error: error.message },
      { status: 500 }
    );
  }
}