// StoreSettlement Model - Weekly/monthly payout records for stores
// Platform collects full payment from customer
// Then settles (gross - commission) to store owner
// This model tracks each settlement batch

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// STORE SETTLEMENT SCHEMA
// ─────────────────────────────────────────────────────────
const StoreSettlementSchema = new Schema(
  {
    // Which store this settlement is for
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: [true, "Store reference is required"],
      index: true,
    },

    // Settlement period dates
    periodStart: {
      type: Date,
      required: [true, "Period start date is required"],
    },
    periodEnd: {
      type: Date,
      required: [true, "Period end date is required"],
    },

    // Total revenue from all delivered orders in this period
    grossAmount: {
      type: Number,
      required: [true, "Gross amount is required"],
      min: 0,
    },

    // Platform commission deducted
    commission: {
      type: Number,
      required: [true, "Commission amount is required"],
      min: 0,
    },

    // Commission percentage used for this settlement
    commissionRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    // Amount to be paid to store (gross - commission)
    netAmount: {
      type: Number,
      required: [true, "Net amount is required"],
      min: 0,
    },

    // Number of orders in this settlement
    orderCount: {
      type: Number,
      required: [true, "Order count is required"],
      min: 0,
    },

    // Delivery fee collected (goes to platform, not store)
    deliveryFeeCollected: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Processing status
    status: {
      type: String,
      enum: {
        values: ["pending", "processing", "completed", "failed"],
        message: "{VALUE} is not a valid settlement status",
      },
      default: "pending",
    },

    // When the actual bank transfer happened
    settledAt: {
      type: Date,
      default: null,
    },

    // Bank transfer reference number
    transferReference: {
      type: String,
      default: null,
      trim: true,
    },

    // Any notes from admin about this settlement
    notes: {
      type: String,
      default: null,
      trim: true,
    },

    // Admin who processed this settlement
    processedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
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
StoreSettlementSchema.index({ storeId: 1, periodStart: -1 });
StoreSettlementSchema.index({ status: 1 });
StoreSettlementSchema.index({ periodStart: -1, periodEnd: -1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Effective commission percentage
StoreSettlementSchema.virtual("effectiveRate").get(function () {
  if (!this.grossAmount) return 0;
  return ((this.commission / this.grossAmount) * 100).toFixed(2);
});

// Settlement period label
StoreSettlementSchema.virtual("periodLabel").get(function () {
  const start = this.periodStart?.toLocaleDateString("en-IN");
  const end = this.periodEnd?.toLocaleDateString("en-IN");
  return `${start} - ${end}`;
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Generate settlement for a store for given period
StoreSettlementSchema.statics.generateSettlement = async function (
  storeId,
  periodStart,
  periodEnd
) {
  const Order = mongoose.model("Order");
  const Store = mongoose.model("Store");

  // Get store commission rate
  const store = await Store.findById(storeId).select("commissionRate");
  if (!store) throw new Error("Store not found");

  // Aggregate delivered orders in period
  const result = await Order.aggregate([
    {
      $match: {
        storeId: new mongoose.Types.ObjectId(storeId),
        status: "delivered",
        createdAt: { $gte: periodStart, $lte: periodEnd },
        paymentStatus: "paid",
      },
    },
    {
      $group: {
        _id: null,
        grossAmount: { $sum: "$subtotal" },
        deliveryFeeCollected: { $sum: "$deliveryFee" },
        orderCount: { $sum: 1 },
      },
    },
  ]);

  if (!result.length || result[0].orderCount === 0) {
    return null; // No orders to settle
  }

  const { grossAmount, deliveryFeeCollected, orderCount } = result[0];
  const commissionRate = store.commissionRate;
  const commission = (grossAmount * commissionRate) / 100;
  const netAmount = grossAmount - commission;

  return this.create({
    storeId,
    periodStart,
    periodEnd,
    grossAmount,
    commission: Math.round(commission),
    commissionRate,
    netAmount: Math.round(netAmount),
    orderCount,
    deliveryFeeCollected,
    status: "pending",
  });
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const StoreSettlement =
  mongoose.models.StoreSettlement ||
  mongoose.model("StoreSettlement", StoreSettlementSchema);

export default StoreSettlement;