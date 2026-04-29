/**
 * POST /api/payments/refund
 * Process refund for a cancelled or problematic order
 * Admin and support agents can initiate refunds
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import Order from '../../../../lib/db/models/Order.js';
import Payment from '../../../../lib/db/models/Payment.js';
import User from '../../../../lib/db/models/User.js';
import WalletTransaction from '../../../../lib/db/models/WalletTransaction.js';
import Notification from '../../../../lib/db/models/Notification.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';

export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    // Only admins and support agents can process refunds
    const allowedRoles = ['super_admin','national_head','support_agent','regional_manager'];
    if (!allowedRoles.includes(authUser.role)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Insufficient permissions to process refunds', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { orderId, amount, reason, refundMethod = 'original' } = body;

    if (!orderId || !reason) {
      return NextResponse.json(
        { success: false, data: null, message: 'orderId and reason are required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    // ── Fetch order and payment ───────────────────────────────────────────
    const [order, payment] = await Promise.all([
      Order.findById(orderId).populate('customerId', 'name phone walletBalance').lean(),
      Payment.findOne({ orderId }).lean()
    ]);

    if (!order) {
      return NextResponse.json(
        { success: false, data: null, message: 'Order not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    if (!payment || payment.status !== 'paid') {
      return NextResponse.json(
        { success: false, data: null, message: 'No paid payment found for this order', error: 'NO_PAYMENT' },
        { status: 400 }
      );
    }

    if (payment.status === 'refunded') {
      return NextResponse.json(
        { success: false, data: null, message: 'Payment has already been refunded', error: 'ALREADY_REFUNDED' },
        { status: 400 }
      );
    }

    // ── Determine refund amount ───────────────────────────────────────────
    const refundAmount = amount || order.totalAmount;

    if (refundAmount <= 0 || refundAmount > order.totalAmount) {
      return NextResponse.json(
        {
          success: false,
          data:    { maxRefund: order.totalAmount },
          message: `Refund amount must be between ₹1 and ₹${order.totalAmount}`,
          error:   'INVALID_AMOUNT'
        },
        { status: 400 }
      );
    }

    // ── Process refund based on method ────────────────────────────────────
    let refundId = null;

    if (refundMethod === 'wallet') {
      // ── Wallet refund (instant) ─────────────────────────────────────────
      const updatedUser = await User.findByIdAndUpdate(
        order.customerId._id,
        { $inc: { walletBalance: refundAmount } },
        { new: true }
      ).lean();

      // Record wallet transaction
      await WalletTransaction.create({
        userId:       order.customerId._id,
        type:         'refund',
        amount:       refundAmount,
        balanceAfter: updatedUser.walletBalance,
        description:  `Refund for order #${order.orderNumber}: ${reason}`,
        orderId
      });

      refundId = `wallet_refund_${Date.now()}`;

    } else if (payment.razorpayPaymentId &&
               payment.razorpayPaymentId !== 'pay_demo001' &&
               !payment.razorpayPaymentId.startsWith('pay_demo') &&
               process.env.RAZORPAY_KEY_SECRET !== 'placeholder') {

      // ── Real Razorpay refund ────────────────────────────────────────────
      try {
        const Razorpay = (await import('razorpay')).default;
        const razorpay = new Razorpay({
          key_id:     process.env.RAZORPAY_KEY_ID,
          key_secret: process.env.RAZORPAY_KEY_SECRET
        });

        const refund = await razorpay.payments.refund(payment.razorpayPaymentId, {
          amount: Math.round(refundAmount * 100), // Convert to paise
          notes:  { reason, orderId }
        });

        refundId = refund.id;

      } catch (razorpayError) {
        console.error('Razorpay refund error:', razorpayError);

        // Fallback to wallet refund
        const updatedUser = await User.findByIdAndUpdate(
          order.customerId._id,
          { $inc: { walletBalance: refundAmount } },
          { new: true }
        ).lean();

        await WalletTransaction.create({
          userId:       order.customerId._id,
          type:         'refund',
          amount:       refundAmount,
          balanceAfter: updatedUser.walletBalance,
          description:  `Refund (gateway failed, added to wallet) for order #${order.orderNumber}`,
          orderId
        });

        refundId = `wallet_fallback_${Date.now()}`;
      }
    } else {
      // ── Demo/COD refund - add to wallet ────────────────────────────────
      const updatedUser = await User.findByIdAndUpdate(
        order.customerId._id,
        { $inc: { walletBalance: refundAmount } },
        { new: true }
      ).lean();

      await WalletTransaction.create({
        userId:       order.customerId._id,
        type:         'refund',
        amount:       refundAmount,
        balanceAfter: updatedUser.walletBalance,
        description:  `Refund for order #${order.orderNumber}: ${reason}`,
        orderId
      });

      refundId = `demo_refund_${Date.now()}`;
    }

    // ── Update payment record ─────────────────────────────────────────────
    const isFullRefund = refundAmount === order.totalAmount;

    await Payment.findByIdAndUpdate(payment._id, {
      status:        isFullRefund ? 'refunded' : 'partially_refunded',
      refundId,
      refundAmount,
      refundReason:  reason,
      refundedAt:    new Date()
    });

    // ── Update order status ────────────────────────────────────────────────
    await Order.findByIdAndUpdate(orderId, {
      paymentStatus: isFullRefund ? 'refunded' : 'paid',
      status:        isFullRefund ? 'refunded' : order.status
    });

    // ── Notify customer ────────────────────────────────────────────────────
    try {
      await Notification.create({
        userId:  order.customerId._id,
        title:   '💰 Refund Processed!',
        message: `₹${refundAmount} has been ${refundMethod === 'wallet' ? 'added to your wallet' : 'refunded to your original payment method'} for order #${order.orderNumber}`,
        type:    'payment',
        data:    { orderId, refundAmount, refundId }
      });
    } catch {}

    return NextResponse.json({
      success: true,
      data:    {
        refundId,
        refundAmount,
        refundMethod: refundId.startsWith('wallet') ? 'wallet' : 'razorpay',
        orderId,
        orderNumber: order.orderNumber
      },
      message: `Refund of ₹${refundAmount} processed successfully`,
      error:   null
    });

  } catch (error) {
    console.error('POST /api/payments/refund error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to process refund', error: error.message },
      { status: 500 }
    );
  }
}