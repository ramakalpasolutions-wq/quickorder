// Rider Model - Delivery personnel profile and performance data
// Links to User model for basic info
// Tracks location, score, earnings, vehicle, and KYC status
// Core to the vehicle assignment and fraud detection systems

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// BANK DETAILS SUB-SCHEMA (for weekly payout)
// ─────────────────────────────────────────────────────────
const RiderBankSchema = new Schema(
  {
    accountNumber: { type: String, trim: true },
    ifscCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    accountName: { type: String, trim: true },
    upiId: { type: String, trim: true },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────
// MAIN RIDER SCHEMA
// ─────────────────────────────────────────────────────────
const RiderSchema = new Schema(
  {
    // Links to User document for name, phone, email, avatar
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      unique: true, // One rider profile per user account
      index: true,
    },

    // Region where this rider operates
    regionId: {
      type: Schema.Types.ObjectId,
      ref: "Region",
      default: null,
      index: true,
    },

    // ── Vehicle Information ──
    vehicleType: {
      type: String,
      enum: {
        values: ["bicycle", "scooty", "bike", "three_wheeler", "four_wheeler"],
        message: "{VALUE} is not a valid vehicle type",
      },
      required: [true, "Vehicle type is required"],
    },
    vehicleNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
    vehicleModel: {
      type: String,
      trim: true,
      default: null,
    },

    // ── KYC Documents ──
    licenseNumber: { type: String, trim: true, default: null },
    licenseExpiry: { type: Date, default: null },
    aadharNumber: {
      type: String,
      trim: true,
      default: null,
      select: false, // Never return in normal queries (sensitive)
    },
    panNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
      select: false,
    },

    // ── Bank Details ──
    bankDetails: {
      type: RiderBankSchema,
      default: () => ({}),
    },

    // ── Availability Status ──
    // isOnline: Rider has turned on their shift
    isOnline: {
      type: Boolean,
      default: false,
      index: true,
    },
    // isAvailable: Not currently on a delivery
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    // KYC verified by admin
    isKycVerified: {
      type: Boolean,
      default: false,
    },
    // Suspended riders cannot receive orders
    isSuspended: {
      type: Boolean,
      default: false,
    },
    suspensionReason: {
      type: String,
      default: null,
    },

    // ── Real-Time Location ──
    // Updated every 30 seconds when online
    // GeoJSON Point for proximity queries
    currentLocation: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
      },
    },
    // When location was last updated (for fraud detection)
    lastLocationAt: {
      type: Date,
      default: null,
    },

    // ── Performance Score (0-100) ──
    // Calculated based on delivery performance events
    score: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },

    // ── Lifetime Statistics ──
    totalDeliveries: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalEarnings: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Percentage of order requests accepted (0-100)
    acceptanceRate: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },

    // Percentage of deliveries completed on time
    onTimeRate: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },

    // Average customer rating
    avgRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalRatings: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Number of fraud flags raised
    fraudFlags: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Total order cancellations after acceptance
    totalCancellations: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ID of the order currently being delivered
    activeOrderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },

    // When rider joined the platform
    joinedAt: {
      type: Date,
      default: Date.now,
    },

    // Last time rider went online
    lastOnlineAt: {
      type: Date,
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

// Geospatial index for finding nearby riders
RiderSchema.index({ currentLocation: "2dsphere" });

// Find available riders by vehicle type
RiderSchema.index({ isOnline: 1, isAvailable: 1, vehicleType: 1 });

// Score-based queries for rider selection algorithm
RiderSchema.index({ score: -1 });

// Region-based filtering
RiderSchema.index({ regionId: 1, isOnline: 1 });

// Performance analytics
RiderSchema.index({ totalDeliveries: -1 });
RiderSchema.index({ avgRating: -1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Performance tier based on score
RiderSchema.virtual("tier").get(function () {
  if (this.score >= 90) return { label: "Elite", color: "gold", emoji: "🏆" };
  if (this.score >= 75) return { label: "Good", color: "silver", emoji: "🥈" };
  if (this.score >= 60) return { label: "Average", color: "bronze", emoji: "🥉" };
  if (this.score >= 40) return { label: "Warning", color: "orange", emoji: "⚠️" };
  return { label: "Suspended", color: "red", emoji: "🚫" };
});

// Check if rider is eligible to receive orders
RiderSchema.virtual("isEligible").get(function () {
  return (
    this.isOnline &&
    this.isAvailable &&
    !this.isSuspended &&
    this.score >= 40 // Minimum score threshold
  );
});

// License expiry status
RiderSchema.virtual("isLicenseExpired").get(function () {
  if (!this.licenseExpiry) return false;
  return new Date() > this.licenseExpiry;
});

// ─────────────────────────────────────────────────────────
// PRE-SAVE HOOKS
// ─────────────────────────────────────────────────────────

// Auto-suspend rider if score drops too low
RiderSchema.pre("save", function (next) {
  if (this.isModified("score") && this.score < 40 && !this.isSuspended) {
    this.isSuspended = true;
    this.suspensionReason = "Score dropped below minimum threshold (40)";
    this.isOnline = false;
    this.isAvailable = false;
  }
  next();
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Find eligible riders near a location, filtered by vehicle type
RiderSchema.statics.findNearbyEligible = async function (
  lng,
  lat,
  vehicleType,
  radiusKm = 3
) {
  return this.find({
    currentLocation: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [lng, lat],
        },
        $maxDistance: radiusKm * 1000, // Convert to meters
      },
    },
    vehicleType,
    isOnline: true,
    isAvailable: true,
    isSuspended: false,
    score: { $gte: 40 }, // Only riders above minimum score
  })
    .populate("userId", "name phone avatarUrl")
    .sort({ score: -1 }) // Best performers first
    .limit(5); // Top 5 candidates
};

// Update rider's average rating after new review
RiderSchema.statics.updateRating = async function (riderId, newRating) {
  const rider = await this.findById(riderId);
  if (!rider) return null;

  // Incremental average calculation
  const totalRatings = rider.totalRatings + 1;
  const avgRating =
    (rider.avgRating * rider.totalRatings + newRating) / totalRatings;

  return this.findByIdAndUpdate(
    riderId,
    {
      $set: {
        avgRating: Math.round(avgRating * 10) / 10, // Round to 1 decimal
        totalRatings,
      },
    },
    { new: true }
  );
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const Rider = mongoose.models.Rider || mongoose.model("Rider", RiderSchema);

export default Rider;