/**
 * GET  /api/cart - Get current cart (from Redis session)
 * POST /api/cart - Cart actions: add, remove, update, clear, promo
 *
 * Note: Cart is stored client-side in localStorage (CartContext)
 * This API handles promo code validation and server-side cart operations
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import Product from '../../../lib/db/models/Product.js';
import PromoCode from '../../../lib/db/models/PromoCode.js';
import Store from '../../../lib/db/models/Store.js';
import { requireAuth } from '../../../lib/middleware/rbac.js';
import { getRedis } from '../../../lib/db/redis.js';

// ─── GET /api/cart ────────────────────────────────────────────────────────────
export async function GET(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    // Try to get cart from Redis
    try {
      const redis = await getRedis();
      if (redis) {
        const cartData = await redis.get(`cart:${authUser.userId}`);
        if (cartData) {
          return NextResponse.json({
            success: true,
            data:    JSON.parse(cartData),
            message: 'Cart fetched from server',
            error:   null
          });
        }
      }
    } catch {}

    // Return empty cart if nothing in Redis
    return NextResponse.json({
      success: true,
      data:    { items: [], storeId: null, promoCode: null },
      message: 'Cart is empty',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/cart error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch cart', error: error.message },
      { status: 500 }
    );
  }
}

// ─── POST /api/cart ───────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const body   = await request.json();
    const { action } = body;

    await connectDB();

    // ── Action: validate promo code ───────────────────────────────────────
    if (action === 'promo') {
      const { code, subtotal } = body;

      if (!code) {
        return NextResponse.json(
          { success: false, data: null, message: 'Promo code is required', error: 'MISSING_CODE' },
          { status: 400 }
        );
      }

      // Find promo code
      const promo = await PromoCode.findOne({
        code:      code.toUpperCase().trim(),
        isActive:  true,
        $or: [
          { expiresAt: { $gt: new Date() } },
          { expiresAt: null }
        ]
      }).lean();

      if (!promo) {
        return NextResponse.json(
          { success: false, data: null, message: 'Invalid or expired promo code', error: 'INVALID_CODE' },
          { status: 400 }
        );
      }

      // Check minimum order amount
      if (subtotal < promo.minOrderAmount) {
        return NextResponse.json(
          {
            success: false,
            data:    { minOrderAmount: promo.minOrderAmount },
            message: `Minimum order amount for this code is ₹${promo.minOrderAmount}`,
            error:   'MIN_ORDER_AMOUNT'
          },
          { status: 400 }
        );
      }

      // Check total usage limit
      if (promo.totalLimit && promo.usedCount >= promo.totalLimit) {
        return NextResponse.json(
          { success: false, data: null, message: 'This promo code has been fully used', error: 'CODE_EXHAUSTED' },
          { status: 400 }
        );
      }

      // Check per-user limit
      if (promo.perUserLimit) {
        const userUsageCount = promo.usages.filter(
          u => u.userId?.toString() === authUser.userId
        ).length;

        if (userUsageCount >= promo.perUserLimit) {
          return NextResponse.json(
            { success: false, data: null, message: `You have already used this code ${promo.perUserLimit} time(s)`, error: 'USER_LIMIT_REACHED' },
            { status: 400 }
          );
        }
      }

      // ── Calculate discount amount ─────────────────────────────────────
      let discount = 0;

      switch (promo.type) {
        case 'percentage':
          discount = Math.round(subtotal * (promo.value / 100));
          // Apply max discount cap
          if (promo.maxDiscount) {
            discount = Math.min(discount, promo.maxDiscount);
          }
          break;

        case 'flat':
          discount = Math.min(promo.value, subtotal);
          break;

        case 'free_delivery':
          // Handled client-side - return delivery fee discount
          discount = promo.maxDiscount || 50;
          break;

        case 'cashback':
          // Cashback applied after order - return 0 discount now
          discount = 0;
          break;
      }

      return NextResponse.json({
        success: true,
        data:    {
          code:         promo.code,
          type:         promo.type,
          value:        promo.value,
          discount,
          description:  `${promo.type === 'percentage' ? `${promo.value}% off` :
                          promo.type === 'flat'          ? `₹${promo.value} off` :
                          promo.type === 'free_delivery' ? 'Free delivery'       :
                          `${promo.value}% cashback`}`,
          isCashback:   promo.type === 'cashback',
          cashbackPct:  promo.type === 'cashback' ? promo.value : 0
        },
        message: discount > 0
          ? `Promo applied! You save ₹${discount}`
          : promo.type === 'cashback'
          ? `${promo.value}% cashback will be added to your wallet after delivery`
          : 'Promo code applied!',
        error: null
      });
    }

    // ── Action: validate cart items ───────────────────────────────────────
    if (action === 'validate') {
      const { items, storeId } = body;

      if (!items?.length || !storeId) {
        return NextResponse.json(
          { success: false, data: null, message: 'Items and storeId required', error: 'VALIDATION_ERROR' },
          { status: 400 }
        );
      }

      // Check store is open
      const store = await Store.findById(storeId)
        .select('isOpen isActive isApproved name')
        .lean();

      if (!store || !store.isActive || !store.isApproved) {
        return NextResponse.json(
          { success: false, data: null, message: 'Store not found', error: 'STORE_NOT_FOUND' },
          { status: 400 }
        );
      }

      if (!store.isOpen) {
        return NextResponse.json(
          { success: false, data: null, message: `${store.name} is currently closed`, error: 'STORE_CLOSED' },
          { status: 400 }
        );
      }

      // Verify all products are available
      const productIds = items.map(i => i.productId);
      const products   = await Product.find({
        _id:         { $in: productIds },
        storeId,
        isAvailable: true
      }).select('_id name price stockQty').lean();

      const unavailable = productIds.filter(
        id => !products.find(p => p._id.toString() === id)
      );

      if (unavailable.length > 0) {
        return NextResponse.json(
          {
            success: false,
            data:    { unavailableIds: unavailable },
            message: 'Some items are no longer available',
            error:   'ITEMS_UNAVAILABLE'
          },
          { status: 400 }
        );
      }

      // Check stock quantities
      const stockIssues = [];
      items.forEach(item => {
        const product = products.find(p => p._id.toString() === item.productId);
        if (product && product.stockQty < item.qty) {
          stockIssues.push({
            productId: item.productId,
            name:      product.name,
            available: product.stockQty,
            requested: item.qty
          });
        }
      });

      if (stockIssues.length > 0) {
        return NextResponse.json(
          {
            success: false,
            data:    { stockIssues },
            message: 'Some items have insufficient stock',
            error:   'INSUFFICIENT_STOCK'
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        data:    { valid: true, store: { name: store.name, isOpen: store.isOpen } },
        message: 'Cart is valid',
        error:   null
      });
    }

    // ── Action: save cart to Redis ────────────────────────────────────────
    if (action === 'save') {
      const { cartData } = body;

      try {
        const redis = await getRedis();
        if (redis) {
          // Save cart for 24 hours
          await redis.setex(
            `cart:${authUser.userId}`,
            86400,
            JSON.stringify(cartData)
          );
        }
      } catch {}

      return NextResponse.json({
        success: true,
        data:    null,
        message: 'Cart saved',
        error:   null
      });
    }

    // ── Action: clear cart ────────────────────────────────────────────────
    if (action === 'clear') {
      try {
        const redis = await getRedis();
        if (redis) {
          await redis.del(`cart:${authUser.userId}`);
        }
      } catch {}

      return NextResponse.json({
        success: true,
        data:    null,
        message: 'Cart cleared',
        error:   null
      });
    }

    return NextResponse.json(
      { success: false, data: null, message: `Unknown action: ${action}`, error: 'INVALID_ACTION' },
      { status: 400 }
    );

  } catch (error) {
    console.error('POST /api/cart error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Cart operation failed', error: error.message },
      { status: 500 }
    );
  }
}