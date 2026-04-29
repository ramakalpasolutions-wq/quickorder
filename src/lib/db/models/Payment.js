// Payment Model - Financial transaction records
// One payment record per order
// Tracks Razorpay payment lifecycle and refund processing
// Used for reconciliation, settlement, and dispute resolution

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// PAYMENT SCHEMA
// ─────────────────────────────────────────────────────────
const PaymentSchema = new Schema(
  {
    // One payment per order (unique constraint)
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: [true, "Order reference is required"],
      unique: true,
      index: true,
    },

    // Customer who made the payment
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer reference is required"],
      index: true,
    },

    // Amount in INR (in rupees, not paise)
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0, "Amount cannot be negative"],
    },

    // Currency code (future international support)
    currency: {
      type: String,
      default: "INR",
      uppercase: true,
    },

    // Payment method used
    method: {
      type: String,
      enum: ["razorpay", "wallet", "cod", "upi", "card", "netbanking"],
      default: "razorpay",
    },

    // Payment status lifecycle
    status: {
      type: String,
      enum: {
        values: ["pending", "paid", "failed", "refunded", "partially_refunded"],
        message: "{VALUE} is not a valid payment status",
      },
      default: "pending",
    },

    // ── Razorpay Identifiers ──
    // razorpayOrderId: Created by us via Razorpay API
    razorpayOrderId: {
      type: String,
      default: null,
      index: true,
    },
    // razorpayPaymentId: Returned by Razorpay after customer pays
    razorpayPaymentId: {
      type: String,
      default: null,
    },
    // Signature for payment verification (HMAC-SHA256)
    razorpaySignature: {
      type: String,
      default: null,
    },

    // ── Refund Details ──
    refundId: {
      type: String,
      default: null,
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    refundReason: {
      type: String,
      default: null,
      trim: true,
    },
    refundedAt: {
      type: Date,
      default: null,
    },
    // Who initiated the refund
    refundInitiatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // ── Settlement ──
    // Whether platform has settled this payment with store
    isSettled: {
      type: Boolean,
      default: false,
    },
    settledAt: {
      type: Date,
      default: null,
    },

    // Raw Razorpay webhook payload (for audit trail)
    webhookPayload: {
      type: Schema.Types.Mixed,
      default: null,
      select: false, // Don't return in normal queries
    },

    // Payment gateway error message (if failed)
    errorMessage: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────
PaymentSchema.index({ orderId: 1 });
PaymentSchema.index({ customerId: 1 });
PaymentSchema.index({ razorpayOrderId: 1 });
PaymentSchema.index({ razorpayPaymentId: 1 });
PaymentSchema.index({ status: 1 });
PaymentSchema.index({ isSettled: 1 });
PaymentSchema.index({ createdAt: -1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Net amount after refund
PaymentSchema.virtual("netAmount").get(function () {
  return this.amount - (this.refundAmount || 0);
});

// Whether a refund was issued
PaymentSchema.virtual("hasRefund").get(function () {
  return this.refundAmount > 0;
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Get total revenue for a time period
PaymentSchema.statics.getTotalRevenue = async function (startDate, endDate) {
  const result = await this.aggregate([
    {
      $match: {
        status: "paid",
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: "$amount" },
        totalRefunds: { $sum: "$refundAmount" },
        transactionCount: { $sum: 1 },
      },
    },
  ]);
  return result[0] || { totalRevenue: 0, totalRefunds: 0, transactionCount: 0 };
};

// Get daily revenue breakdown
PaymentSchema.statics.getDailyRevenue = async function (days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return this.aggregate([
    {
      $match: {
        status: "paid",
        createdAt: { $gte: since },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
          day: { $dayOfMonth: "$createdAt" },
        },
        revenue: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
  ]);
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const Payment =
  mongoose.models.Payment || mongoose.model("Payment", PaymentSchema);

export default Payment;