// RiderEarning Model - Individual earning entries for riders
// Every delivery creates multiple earning records (base + distance + tips)
// Used for weekly payout calculation and earnings dashboard
// Riders can see a complete breakdown of how they earned

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// EARNING TYPE DEFINITIONS
// Each delivery can generate multiple earning entries
// ─────────────────────────────────────────────────────────
export const EARNING_TYPES = {
  base: "Base delivery pay",           // Fixed amount per delivery
  distance: "Distance-based pay",      // Per km charge
  incentive: "Incentive bonus",        // Target completion bonus
  tip: "Customer tip",                 // Direct tip from customer
  bonus: "Platform bonus",             // Special platform reward
  surge: "Surge pricing bonus",        // Peak hours / bad weather
};

// ─────────────────────────────────────────────────────────
// MAIN RIDER EARNING SCHEMA
// ─────────────────────────────────────────────────────────
const RiderEarningSchema = new Schema(
  {
    // Which rider earned this
    riderId: {
      type: Schema.Types.ObjectId,
      ref: "Rider",
      required: [true, "Rider reference is required"],
      index: true,
    },

    // Related order (null for bonuses without specific orders)
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },

    // Type of earning
    type: {
      type: String,
      enum: {
        values: Object.keys(EARNING_TYPES),
        message: "{VALUE} is not a valid earning type",
      },
      required: [true, "Earning type is required"],
    },

    // Amount in INR (positive = credit, negative = deduction)
    amount: {
      type: Number,
      required: [true, "Amount is required"],
    },

    // Human-readable description for earnings breakdown
    description: {
      type: String,
      trim: true,
      default: null,
    },

    // Distance covered (for distance-based earnings)
    distanceKm: {
      type: Number,
      default: null,
      min: 0,
    },

    // Whether this earning has been included in a payout
    isPaid: {
      type: Boolean,
      default: false,
      index: true,
    },

    // When it was paid out
    paidAt: {
      type: Date,
      default: null,
    },

    // Reference to the settlement batch this was paid in
    settlementId: {
      type: Schema.Types.ObjectId,
      default: null,
    },

    // Date this earning was for (used for daily/weekly grouping)
    earnedDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// ─────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────

// Primary query: earnings history for a rider
RiderEarningSchema.index({ riderId: 1, createdAt: -1 });

// Payout processing: find unpaid earnings
RiderEarningSchema.index({ riderId: 1, isPaid: 1 });

// Order-specific earnings lookup
RiderEarningSchema.index({ orderId: 1 });

// Date-based grouping for weekly reports
RiderEarningSchema.index({ riderId: 1, earnedDate: -1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Human-readable type label
RiderEarningSchema.virtual("typeLabel").get(function () {
  return EARNING_TYPES[this.type] || this.type;
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Calculate total unpaid earnings for a rider
RiderEarningSchema.statics.getTotalUnpaid = async function (riderId) {
  const result = await this.aggregate([
    {
      $match: {
        riderId: new mongoose.Types.ObjectId(riderId),
        isPaid: false,
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
  ]);
  return result[0] || { total: 0, count: 0 };
};

// Get daily earnings summary for a rider
RiderEarningSchema.statics.getDailySummary = async function (
  riderId,
  days = 7
) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  return this.aggregate([
    {
      $match: {
        riderId: new mongoose.Types.ObjectId(riderId),
        earnedDate: { $gte: since },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$earnedDate" },
          month: { $month: "$earnedDate" },
          day: { $dayOfMonth: "$earnedDate" },
        },
        totalAmount: { $sum: "$amount" },
        deliveryCount: {
          $sum: { $cond: [{ $eq: ["$type", "base"] }, 1, 0] },
        },
        breakdown: {
          $push: {
            type: "$type",
            amount: "$amount",
          },
        },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
  ]);
};

// Create earnings for a completed delivery
// Called automatically when order is marked delivered
RiderEarningSchema.statics.createDeliveryEarnings = async function (
  riderId,
  orderId,
  distanceKm,
  settings = {}
) {
  const baseAmount = settings.base_rider_pay || 30;
  const perKmRate = settings.per_km_rider_rate || 8;
  const distanceAmount = distanceKm * perKmRate;

  // Create base pay entry
  const earnings = [
    {
      riderId,
      orderId,
      type: "base",
      amount: baseAmount,
      description: "Base delivery pay",
      earnedDate: new Date(),
    },
    {
      riderId,
      orderId,
      type: "distance",
      amount: Math.round(distanceAmount),
      description: `Distance pay (${distanceKm.toFixed(1)} km × ₹${perKmRate}/km)`,
      distanceKm,
      earnedDate: new Date(),
    },
  ];

  // Insert all earning records
  const created = await this.insertMany(earnings);

  // Update rider's total earnings
  const totalEarned = earnings.reduce((sum, e) => sum + e.amount, 0);
  await mongoose.model("Rider").findByIdAndUpdate(riderId, {
    $inc: { totalEarnings: totalEarned, totalDeliveries: 1 },
  });

  return { earnings: created, totalEarned };
};

// Mark earnings as paid for a settlement
RiderEarningSchema.statics.markAsPaid = async function (
  riderId,
  settlementId
) {
  return this.updateMany(
    { riderId, isPaid: false },
    {
      $set: {
        isPaid: true,
        paidAt: new Date(),
        settlementId,
      },
    }
  );
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const RiderEarning =
  mongoose.models.RiderEarning ||
  mongoose.model("RiderEarning", RiderEarningSchema);

export default RiderEarning;