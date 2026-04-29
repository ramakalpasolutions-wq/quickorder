// PromoCode Model - Discount codes and offers management
// Supports: percentage discount, flat discount, free delivery, cashback
// Tracks per-user usage to prevent abuse
// TTL-based expiry with usage limits

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// USAGE TRACKING SUB-SCHEMA
// Records each time a promo code was used
// ─────────────────────────────────────────────────────────
const PromoUsageSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    discount: {
      type: Number,
      required: true,
      min: 0,
    },
    usedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────
// MAIN PROMO CODE SCHEMA
// ─────────────────────────────────────────────────────────
const PromoCodeSchema = new Schema(
  {
    // Unique promo code string (always uppercase)
    code: {
      type: String,
      required: [true, "Promo code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [3, "Code must be at least 3 characters"],
      maxlength: [20, "Code cannot exceed 20 characters"],
    },

    // Type determines how discount is calculated
    type: {
      type: String,
      enum: {
        values: ["percentage", "flat", "free_delivery", "cashback"],
        message: "{VALUE} is not a valid promo type",
      },
      required: [true, "Promo type is required"],
    },

    // Discount value
    // For percentage: 0-100 (percent off)
    // For flat: amount in INR
    // For free_delivery: ignored (delivery fee = 0)
    // For cashback: amount credited to wallet
    value: {
      type: Number,
      required: [true, "Discount value is required"],
      min: [0, "Value cannot be negative"],
    },

    // Minimum order amount to apply this code
    minOrderAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Cap on percentage discounts (e.g., max ₹100 off)
    maxDiscount: {
      type: Number,
      default: null,
    },

    // Total number of times code can be used (across all users)
    totalLimit: {
      type: Number,
      default: null, // null = unlimited
    },

    // Times each user can use this code
    perUserLimit: {
      type: Number,
      default: 1,
      min: 1,
    },

    // How many times it has been used total
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Which categories this code applies to
    // ['all'] means any category
    applicableFor: {
      type: [String],
      enum: ["all", "food", "grocery", "pharmacy", "courier"],
      default: ["all"],
    },

    // Specific stores this applies to (empty = all stores)
    applicableStores: [
      {
        type: Schema.Types.ObjectId,
        ref: "Store",
      },
    ],

    // Code expiry date (null = never expires)
    expiresAt: {
      type: Date,
      default: null,
    },

    // Whether this code is currently active
    isActive: {
      type: Boolean,
      default: true,
    },

    // Marketing description shown in offers page
    description: {
      type: String,
      trim: true,
      default: null,
    },

    // Usage history for per-user tracking
    usages: {
      type: [PromoUsageSchema],
      default: [],
    },

    // Created by admin reference
    createdBy: {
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
PromoCodeSchema.index({ code: 1 });
PromoCodeSchema.index({ isActive: 1, expiresAt: 1 });
PromoCodeSchema.index({ "usages.userId": 1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Check if promo code has expired
PromoCodeSchema.virtual("isExpired").get(function () {
  if (!this.expiresAt) return false;
  return new Date() > this.expiresAt;
});

// Check if total usage limit reached
PromoCodeSchema.virtual("isLimitReached").get(function () {
  if (!this.totalLimit) return false;
  return this.usedCount >= this.totalLimit;
});

// Whether the code is currently usable
PromoCodeSchema.virtual("isUsable").get(function () {
  return this.isActive && !this.isExpired && !this.isLimitReached;
});

// ─────────────────────────────────────────────────────────
// INSTANCE METHODS
// ─────────────────────────────────────────────────────────

// Check if a specific user can use this code
PromoCodeSchema.methods.canUserUse = function (userId) {
  if (!this.isUsable) return { canUse: false, reason: "Code is not active" };

  // Count how many times this user has used this code
  const userUsages = this.usages.filter(
    (u) => u.userId.toString() === userId.toString()
  ).length;

  if (userUsages >= this.perUserLimit) {
    return {
      canUse: false,
      reason: `You have already used this code ${userUsages} time(s)`,
    };
  }

  return { canUse: true, reason: null };
};

// Calculate discount amount for a given order value
PromoCodeSchema.methods.calculateDiscount = function (
  orderAmount,
  deliveryFee = 0
) {
  if (!this.isUsable) return 0;
  if (orderAmount < this.minOrderAmount) return 0;

  let discount = 0;

  switch (this.type) {
    case "percentage":
      discount = (orderAmount * this.value) / 100;
      if (this.maxDiscount) discount = Math.min(discount, this.maxDiscount);
      break;

    case "flat":
      discount = Math.min(this.value, orderAmount);
      break;

    case "free_delivery":
      discount = deliveryFee;
      break;

    case "cashback":
      // Cashback is credited after delivery, not immediate discount
      discount = 0;
      break;

    default:
      discount = 0;
  }

  return Math.round(discount);
};

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Find and validate a promo code
PromoCodeSchema.statics.validateCode = async function (
  code,
  userId,
  orderAmount,
  category = "all"
) {
  const promo = await this.findOne({
    code: code.toUpperCase(),
    isActive: true,
  });

  if (!promo) return { valid: false, reason: "Invalid promo code" };
  if (promo.isExpired) return { valid: false, reason: "Promo code has expired" };
  if (promo.isLimitReached) return { valid: false, reason: "Promo code usage limit reached" };

  // Check category applicability
  if (
    !promo.applicableFor.includes("all") &&
    !promo.applicableFor.includes(category)
  ) {
    return { valid: false, reason: "Code not applicable for this category" };
  }

  // Check minimum order amount
  if (orderAmount < promo.minOrderAmount) {
    return {
      valid: false,
      reason: `Minimum order amount is ₹${promo.minOrderAmount}`,
    };
  }

  // Check user usage limit
  const { canUse, reason } = promo.canUserUse(userId);
  if (!canUse) return { valid: false, reason };

  return { valid: true, promo };
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const PromoCode =
  mongoose.models.PromoCode || mongoose.model("PromoCode", PromoCodeSchema);

export default PromoCode;