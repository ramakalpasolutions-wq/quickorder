/**
 * POST /api/payments/create-order
 * Creates a Razorpay order for online payment
 * Returns razorpay order ID to frontend for checkout
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Order from '../../../../lib/db/models/Order.js';
import Payment from '../../../../lib/db/models/Payment.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { rateLimitPayment, rateLimitResponse, getClientIP } from '../../../../lib/middleware/rateLimit.js';

// ─── Initialize Razorpay ──────────────────────────────────────────────────────
// We import dynamically to handle missing credentials gracefully
async function getRazorpay() {
  try {
    const Razorpay = (await import('razorpay')).default;
    const keyId     = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret || keyId === 'rzp_test_placeholder') {
      return null; // Razorpay not configured
    }

    return new Razorpay({ key_id: keyId, key_secret: keySecret });
  } catch {
    return null;
  }
}

export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    // Only customers can initiate payments
    if (!['customer', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Only customers can initiate payments', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // ── Rate limiting: max 10 payment attempts per hour ───────────────────
    const rateResult = await rateLimitPayment(authUser.userId);
    if (!rateResult.allowed) {
      return rateLimitResponse(rateResult.resetIn, 'Too many payment attempts. Please wait.');
    }

    const body = await request.json();
    const { orderId, amount, currency = 'INR' } = body;

    if (!orderId || !amount) {
      return NextResponse.json(
        { success: false, data: null, message: 'orderId and amount are required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    if (amount < 1) {
      return NextResponse.json(
        { success: false, data: null, message: 'Amount must be at least ₹1', error: 'INVALID_AMOUNT' },
        { status: 400 }
      );
    }

    await connectDB();

    // ── Verify order belongs to customer and is in valid state ────────────
    const order = await Order.findById(orderId).lean();

    if (!order) {
      return NextResponse.json(
        { success: false, data: null, message: 'Order not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    if (order.customerId.toString() !== authUser.userId) {
      return NextResponse.json(
        { success: false, data: null, message: 'You can only pay for your own orders', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    if (order.paymentStatus === 'paid') {
      return NextResponse.json(
        { success: false, data: null, message: 'Order is already paid', error: 'ALREADY_PAID' },
        { status: 400 }
      );
    }

    // ── Verify amount matches order total ─────────────────────────────────
    if (Math.abs(amount - order.totalAmount) > 1) { // Allow ₹1 rounding difference
      return NextResponse.json(
        {
          success: false,
          data:    { expectedAmount: order.totalAmount, providedAmount: amount },
          message: 'Payment amount does not match order total',
          error:   'AMOUNT_MISMATCH'
        },
        { status: 400 }
      );
    }

    // ── Try Razorpay integration ──────────────────────────────────────────
    const razorpay = await getRazorpay();

    if (!razorpay) {
      // Demo mode - simulate payment order creation
      const demoRazorpayOrderId = `order_demo_${Date.now()}`;

      await Order.findByIdAndUpdate(orderId, {
        razorpayOrderId: demoRazorpayOrderId
      });

      await Payment.findOneAndUpdate(
        { orderId },
        {
          orderId,
          customerId:     authUser.userId,
          amount,
          currency,
          method:         'razorpay',
          status:         'pending',
          razorpayOrderId: demoRazorpayOrderId
        },
        { upsert: true, new: true }
      );

      return NextResponse.json({
        success: true,
        data:    {
          razorpayOrderId: demoRazorpayOrderId,
          amount:          amount * 100, // Razorpay expects paise
          currency,
          keyId:           process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_demo',
          orderId,
          orderNumber:     order.orderNumber,
          prefill: {
            name:    authUser.name || '',
            contact: authUser.phone || ''
          },
          demo:            true,
          note:            'Demo mode - no real payment will be charged'
        },
        message: 'Payment order created (demo mode)',
        error:   null
      });
    }

    // ── Real Razorpay order creation ──────────────────────────────────────
    const razorpayOrder = await razorpay.orders.create({
      amount:   Math.round(amount * 100), // Convert to paise
      currency,
      receipt:  `qd_${order.orderNumber}`,
      notes:    {
        orderId:     orderId,
        orderNumber: order.orderNumber,
        customerId:  authUser.userId
      }
    });

    // ── Save razorpay order ID to our order ───────────────────────────────
    await Order.findByIdAndUpdate(orderId, {
      razorpayOrderId: razorpayOrder.id
    });

    // ── Create or update payment record ───────────────────────────────────
    await Payment.findOneAndUpdate(
      { orderId },
      {
        orderId,
        customerId:      authUser.userId,
        amount,
        currency,
        method:          'razorpay',
        status:          'pending',
        razorpayOrderId: razorpayOrder.id
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      success: true,
      data:    {
        razorpayOrderId: razorpayOrder.id,
        amount:          razorpayOrder.amount,
        currency:        razorpayOrder.currency,
        keyId:           process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        orderId,
        orderNumber:     order.orderNumber,
        prefill: {
          name:    authUser.name  || '',
          contact: authUser.phone || ''
        }
      },
      message: 'Payment order created. Complete payment to confirm order.',
      error:   null
    });

  } catch (error) {
    console.error('POST /api/payments/create-order error:', error);

    // Handle Razorpay specific errors
    if (error.statusCode) {
      return NextResponse.json(
        {
          success: false,
          data:    null,
          message: error.error?.description || 'Payment gateway error',
          error:   'RAZORPAY_ERROR'
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { success: false, data: null, message: 'Failed to create payment order', error: error.message },
      { status: 500 }
    );
  }
}