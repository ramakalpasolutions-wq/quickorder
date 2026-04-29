// Store Model - Represents restaurants, grocery shops, pharmacies, couriers
// Multi-category platform: food, grocery, pharmacy, courier
// Geospatial indexed for proximity-based store discovery

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// WORKING HOURS SUB-SCHEMA
// ─────────────────────────────────────────────────────────
const WorkingHoursSchema = new Schema(
  {
    opening: { type: String, default: "08:00" },
    closing: { type: String, default: "22:00" },
    // Days open as short codes
    days: {
      type: [String],
      enum: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
      default: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
    },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────
// BANK DETAILS SUB-SCHEMA (for settlement payouts)
// ─────────────────────────────────────────────────────────
const BankDetailsSchema = new Schema(
  {
    accountNumber: { type: String, trim: true },
    ifscCode: {
      type: String,
      trim: true,
      uppercase: true,
      match: [/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code format"],
    },
    accountName: { type: String, trim: true },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────
// MAIN STORE SCHEMA
// ─────────────────────────────────────────────────────────
const StoreSchema = new Schema(
  {
    // Reference to User with store_owner role
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Store owner is required"],
      index: true,
    },

    // Which operational region this store belongs to
    regionId: {
      type: Schema.Types.ObjectId,
      ref: "Region",
      required: [true, "Region is required"],
      index: true,
    },

    // Store display name
    name: {
      type: String,
      required: [true, "Store name is required"],
      trim: true,
      maxlength: [100, "Store name cannot exceed 100 characters"],
    },

    // URL-friendly unique identifier
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Platform category determines commission rate and icon
    category: {
      type: String,
      enum: {
        values: ["food", "grocery", "pharmacy", "courier"],
        message: "{VALUE} is not a valid category",
      },
      required: [true, "Category is required"],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },

    // Cloudinary URLs for store images
    imageUrl: { type: String, default: null }, // Logo/thumbnail
    coverUrl: { type: String, default: null }, // Banner image

    phone: {
      type: String,
      required: [true, "Store phone is required"],
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },

    // Physical address
    address: {
      type: String,
      required: [true, "Store address is required"],
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },

    // GeoJSON Point for location-based queries
    location: {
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

    // Customer rating data
    rating: {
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

    // Business configuration
    commissionRate: {
      type: Number,
      default: 20, // Percentage taken by platform
      min: 0,
      max: 100,
    },
    minOrderAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    deliveryFee: {
      type: Number,
      default: 25,
      min: 0,
    },
    avgPrepTime: {
      type: Number,
      default: 20, // Minutes to prepare an average order
      min: 0,
    },

    // Schedule configuration
    workingHours: {
      type: WorkingHoursSchema,
      default: () => ({}),
    },

    // Status flags
    isOpen: {
      type: Boolean,
      default: true, // Manual toggle by store owner
    },
    isActive: {
      type: Boolean,
      default: true, // Platform-level activation
    },
    isApproved: {
      type: Boolean,
      default: false, // Must be approved by admin before going live
    },
    isFeatured: {
      type: Boolean,
      default: false, // Featured stores shown prominently
    },

    // Performance metrics (denormalized for quick stats)
    totalOrders: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalRevenue: {
      type: Number,
      default: 0,
      min: 0,
    },

    // SEO and search tags
    tags: {
      type: [String],
      default: [],
    },

    // Bank details for weekly settlements
    bankDetails: {
      type: BankDetailsSchema,
      default: () => ({}),
    },

    // Reason for rejection if not approved
    rejectionReason: {
      type: String,
      default: null,
    },

    // When the store was approved
    approvedAt: {
      type: Date,
      default: null,
    },
    approvedBy: {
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
// INDEXES - Critical for performance
// ─────────────────────────────────────────────────────────

// Geospatial index for proximity search ("stores near me")
StoreSchema.index({ location: "2dsphere" });

// Compound index for browsing stores by category with filters
StoreSchema.index({ category: 1, isActive: 1, isApproved: 1 });
StoreSchema.index({ regionId: 1, category: 1, isActive: 1 });
StoreSchema.index({ regionId: 1, isApproved: 1 });

// URL routing index
StoreSchema.index({ slug: 1 });

// Analytics queries
StoreSchema.index({ rating: -1 });
StoreSchema.index({ totalOrders: -1 });
StoreSchema.index({ isFeatured: 1, rating: -1 });
StoreSchema.index({ ownerId: 1 });
StoreSchema.index({ createdAt: -1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Is the store currently accepting orders?
StoreSchema.virtual("isCurrentlyOpen").get(function () {
  if (!this.isOpen || !this.isActive || !this.isApproved) return false;

  const now = new Date();
  const dayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const today = dayNames[now.getDay()];

  // Check if today is in operating days
  if (!this.workingHours.days.includes(today)) return false;

  // Check if current time is within opening hours
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
  return (
    currentTime >= this.workingHours.opening &&
    currentTime <= this.workingHours.closing
  );
});

// Discount percentage shown on store card
StoreSchema.virtual("discountBadge").get(function () {
  return this.isFeatured ? "Featured" : null;
});

// ─────────────────────────────────────────────────────────
// PRE-SAVE HOOKS
// ─────────────────────────────────────────────────────────

// Auto-generate slug from store name
StoreSchema.pre("save", async function (next) {
  if (this.isModified("name") && !this.slug) {
    let baseSlug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "") // Remove special chars
      .replace(/\s+/g, "-") // Spaces to hyphens
      .replace(/-+/g, "-") // Multiple hyphens to single
      .trim();

    // Add random suffix to ensure uniqueness
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    this.slug = `${baseSlug}-${randomSuffix}`;
  }
  next();
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Find stores near a coordinate within radius
StoreSchema.statics.findNearby = async function (lat, lng, radiusKm = 10, category = null) {
  const query = {
    location: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [lng, lat],
        },
        $maxDistance: radiusKm * 1000, // Convert km to meters
      },
    },
    isActive: true,
    isApproved: true,
  };

  if (category) query.category = category;

  return this.find(query).select("-bankDetails -rejectionReason");
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const Store = mongoose.models.Store || mongoose.model("Store", StoreSchema);

export default Store;