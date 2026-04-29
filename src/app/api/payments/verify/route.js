/**
 * POST /api/payments/verify
 * Verifies Razorpay payment signature after successful payment
 * Updates order payment status and creates payment record
 */

import { NextResponse } from 'next/server';
import crypto from 'crypto';
import connectDB from '../../../../lib/db/mongoose.js';
import Order from '../../../../lib/db/models/Order.js';
import Payment from '../../../../lib/db/models/Payment.js';
import User from '../../../../lib/db/models/User.js';
import Notification from '../../../../lib/db/models/Notification.js';
import WalletTransaction from '../../../../lib/db/models/WalletTransaction.js';
import PromoCode from '../../../../lib/db/models/PromoCode.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import { getRedis } from '../../../../lib/db/redis.js';

export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const body = await request.json();

    const {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      orderId,
      // For demo mode
      demo = false
    } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, data: null, message: 'orderId is required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    // ── Fetch order ───────────────────────────────────────────────────────
    const order = await Order.findById(orderId).lean();

    if (!order) {
      return NextResponse.json(
        { success: false, data: null, message: 'Order not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    if (order.customerId.toString() !== authUser.userId) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    if (order.paymentStatus === 'paid') {
      return NextResponse.json(
        { success: false, data: null, message: 'Order is already paid', error: 'ALREADY_PAID' },
        { status: 400 }
      );
    }

    // ── Handle demo mode ──────────────────────────────────────────────────
    if (demo || process.env.DEMO_MODE === 'true' ||
        !process.env.RAZORPAY_KEY_SECRET ||
        process.env.RAZORPAY_KEY_SECRET === 'placeholder') {

      // Skip signature verification in demo mode
      await markOrderAsPaid(order, orderId, authUser, {
        razorpayOrderId:   razorpayOrderId   || `order_demo_${Date.now()}`,
        razorpayPaymentId: razorpayPaymentId || `pay_demo_${Date.now()}`,
        razorpaySignature: razorpaySignature || 'demo_signature'
      });

      return NextResponse.json({
        success: true,
        data:    { orderId, status: 'paid', demo: true },
        message: '✅ Payment verified (demo mode)! Your order is confirmed.',
        error:   null
      });
    }

    // ── Real Razorpay signature verification ──────────────────────────────
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { success: false, data: null, message: 'Payment verification data is incomplete', error: 'INCOMPLETE_DATA' },
        { status: 400 }
      );
    }

    // Generate expected signature
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    // Compare signatures using timing-safe comparison
    const sigBuffer      = Buffer.from(razorpaySignature,   'hex');
    const expectedBuffer = Buffer.from(expectedSignature,   'hex');

    const isValid = sigBuffer.length === expectedBuffer.length &&
                    crypto.timingSafeEqual(sigBuffer, expectedBuffer);

    if (!isValid) {
      // Log failed verification attempt
      console.error('Payment signature mismatch:', {
        orderId,
        razorpayOrderId,
        razorpayPaymentId
      });

      // Update payment as failed
      await Payment.findOneAndUpdate(
        { orderId },
        { status: 'failed' }
      );

      return NextResponse.json(
        { success: false, data: null, message: 'Payment verification failed. Please contact support.', error: 'SIGNATURE_MISMATCH' },
        { status: 400 }
      );
    }

    // ── Signature valid - mark order as paid ──────────────────────────────
    await markOrderAsPaid(order, orderId, authUser, {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    });

    return NextResponse.json({
      success: true,
      data:    { orderId, status: 'paid' },
      message: '🎉 Payment verified! Your order is confirmed.',
      error:   null
    });

  } catch (error) {
    console.error('POST /api/payments/verify error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Payment verification failed', error: error.message },
      { status: 500 }
    );
  }
}

// ─── Helper: Mark order as paid and handle side effects ─────────────────────
async function markOrderAsPaid(order, orderId, authUser, paymentData) {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = paymentData;

  // ── Update order payment status ───────────────────────────────────────
  await Order.findByIdAndUpdate(orderId, {
    paymentStatus:     'paid',
    razorpayOrderId,
    razorpayPaymentId
  });

  // ── Update payment record ──────────────────────────────────────────────
  await Payment.findOneAndUpdate(
    { orderId },
    {
      status:            'paid',
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature: razorpaySignature || null
    },
    { upsert: true }
  );

  // ── Handle promo code usage recording ────────────────────────────────
  if (order.promoCode && order.promoDiscount > 0) {
    await PromoCode.findOneAndUpdate(
      { code: order.promoCode },
      {
        $inc:  { usedCount: 1 },
        $push: {
          usages: {
            userId:  authUser.userId,
            orderId,
            discount: order.promoDiscount,
            usedAt:  new Date()
          }
        }
      }
    );
  }

  // ── Handle cashback to wallet if applicable ───────────────────────────
  if (order.promoCode) {
    const promo = await PromoCode.findOne({ code: order.promoCode }).lean();
    if (promo?.type === 'cashback') {
      const cashbackAmount = Math.round(order.subtotal * (promo.value / 100));

      if (cashbackAmount > 0) {
        const user = await User.findByIdAndUpdate(
          authUser.userId,
          { $inc: { walletBalance: cashbackAmount } },
          { new: true }
        ).lean();

        await WalletTransaction.create({
          userId:       authUser.userId,
          type:         'cashback',
          amount:       cashbackAmount,
          balanceAfter: user.walletBalance,
          description:  `Cashback for order #${order.orderNumber}`,
          orderId
        });
      }
    }
  }

  // ── Update Redis status cache ─────────────────────────────────────────
  try {
    const redis = await getRedis();
    if (redis) {
      await redis.setex(`order:status:${orderId}`, 86400, 'pending');

      // Publish payment success event
      await redis.publish(`order:${orderId}`, JSON.stringify({
        type:    'payment_success',
        orderId,
        status:  'pending'
      }));
    }
  } catch {}

  // ── Create notification for customer ──────────────────────────────────
  try {
    await Notification.create({
      userId:  authUser.userId,
      title:   '💳 Payment Successful!',
      message: `Payment of ₹${order.totalAmount} confirmed for order #${order.orderNumber}`,
      type:    'payment',
      data:    { orderId, amount: order.totalAmount }
    });
  } catch {}
}