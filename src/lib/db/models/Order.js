// Order Model - Core transactional entity of the platform
// Tracks complete lifecycle from placement to delivery
// Embeds items snapshot (not references) to preserve order history
// even if products are deleted or prices change later

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// ORDER ITEM SUB-SCHEMA
// Snapshot of product at time of order (not a live reference)
// This ensures order history remains accurate even if product
// is deleted, renamed, or repriced
// ─────────────────────────────────────────────────────────
const OrderItemSchema = new Schema(
  {
    // Reference kept for analytics but not required for display
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    name: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
    },
    // Weight snapshot for vehicle assignment verification
    weightKg: {
      type: Number,
      default: 0.5,
    },
    // Emoji snapshot for display without DB lookup
    imageEmoji: {
      type: String,
      default: "📦",
    },
    // Pre-calculated subtotal for this line item
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false } // No separate _id for embedded items
);

// ─────────────────────────────────────────────────────────
// DELIVERY ADDRESS SUB-SCHEMA
// Snapshot of address at time of order
// ─────────────────────────────────────────────────────────
const DeliveryAddressSchema = new Schema(
  {
    fullAddress: { type: String, required: true },
    landmark: { type: String, default: null },
    city: { type: String, default: null },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    // Delivery instructions (e.g., "Leave at door")
    instructions: { type: String, default: null },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────
// TIMELINE SUB-SCHEMA
// Records exact timestamps for each status transition
// Used for ETA calculation, SLA tracking, and analytics
// ─────────────────────────────────────────────────────────
const TimelineSchema = new Schema(
  {
    placedAt: { type: Date, default: Date.now },
    acceptedAt: { type: Date, default: null },
    preparingAt: { type: Date, default: null },
    readyAt: { type: Date, default: null },
    riderAssignedAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    outForDeliveryAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────
// MAIN ORDER SCHEMA
// ─────────────────────────────────────────────────────────
const OrderSchema = new Schema(
  {
    // Human-readable order identifier shown to customers
    // Format: QD + timestamp + random (e.g., QD1234567890AB)
    orderNumber: {
      type: String,
      unique: true,
      required: true,
      uppercase: true,
    },

    // ── Parties involved ──
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer is required"],
      index: true,
    },
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: [true, "Store is required"],
      index: true,
    },
    riderId: {
      type: Schema.Types.ObjectId,
      ref: "Rider",
      default: null, // Assigned after store accepts
      index: true,
    },

    // ── Order Status ──
    // Complete lifecycle state machine
    status: {
      type: String,
      enum: {
        values: [
          "pending",           // Order placed, waiting for store
          "accepted",          // Store accepted the order
          "preparing",         // Store is preparing the order
          "ready",             // Order ready for pickup
          "rider_assigned",    // Rider has been assigned
          "picked_up",         // Rider picked up from store
          "out_for_delivery",  // Rider heading to customer
          "delivered",         // Successfully delivered
          "cancelled",         // Order cancelled
          "refunded",          // Refund processed
        ],
        message: "{VALUE} is not a valid order status",
      },
      default: "pending",
    },

    // ── Order Items (snapshot) ──
    items: {
      type: [OrderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "Order must have at least one item",
      },
    },

    // ── Pricing Breakdown ──
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryFee: {
      type: Number,
      default: 25,
      min: 0,
    },
    platformFee: {
      type: Number,
      default: 5,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Final amount charged to customer
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    // ── Payment ──
    paymentMethod: {
      type: String,
      enum: ["razorpay", "wallet", "cod", "upi"],
      default: "razorpay",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    // Razorpay identifiers for reconciliation
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },

    // ── Delivery Details ──
    deliveryAddress: {
      type: DeliveryAddressSchema,
      required: true,
    },

    // ── Vehicle Assignment ──
    // Determined by total weight + volume algorithm
    vehicleType: {
      type: String,
      enum: ["bicycle", "scooty", "bike", "three_wheeler", "four_wheeler"],
      default: null,
    },
    totalWeightKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalVolumeCm3: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Estimated delivery time in minutes
    estimatedDeliveryMin: {
      type: Number,
      default: null,
    },

    // ── Status Timeline ──
    timeline: {
      type: TimelineSchema,
      default: () => ({}),
    },

    // ── Cancellation Info ──
    cancellationReason: { type: String, default: null },
    cancelledBy: {
      type: String,
      enum: ["customer", "store", "rider", "system", "admin", null],
      default: null,
    },

    // ── Promotions ──
    promoCode: { type: String, default: null, uppercase: true },
    promoDiscount: { type: Number, default: 0, min: 0 },

    // ── Ratings (set after delivery) ──
    storeRating: { type: Number, min: 1, max: 5, default: null },
    riderRating: { type: Number, min: 1, max: 5, default: null },
    storeReview: { type: String, default: null },
    riderReview: { type: String, default: null },
    isRated: { type: Boolean, default: false },

    // Special instructions for the store
    specialInstructions: { type: String, default: null },

    // Whether this is a reorder of a previous order
    isReorder: { type: Boolean, default: false },
    originalOrderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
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

// Primary lookup patterns
OrderSchema.index({ customerId: 1, status: 1 });
OrderSchema.index({ storeId: 1, status: 1 });
OrderSchema.index({ riderId: 1, status: 1 });
OrderSchema.index({ orderNumber: 1 });

// Time-based queries for analytics and history
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ "timeline.placedAt": -1 });

// Payment reconciliation queries
OrderSchema.index({ razorpayOrderId: 1 });
OrderSchema.index({ paymentStatus: 1 });

// Admin dashboard - active orders monitoring
OrderSchema.index({ status: 1, createdAt: -1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Check if order is in an active (non-terminal) state
OrderSchema.virtual("isActive").get(function () {
  return !["delivered", "cancelled", "refunded"].includes(this.status);
});

// Calculate how long this order has been in current status
OrderSchema.virtual("statusDurationMin").get(function () {
  const now = Date.now();
  const placed = this.timeline.placedAt?.getTime() || this.createdAt?.getTime();
  return placed ? Math.floor((now - placed) / 60000) : 0;
});

// Get the total item count
OrderSchema.virtual("totalItems").get(function () {
  return this.items.reduce((sum, item) => sum + item.qty, 0);
});

// Check if order can be cancelled
OrderSchema.virtual("canCancel").get(function () {
  return ["pending", "accepted"].includes(this.status);
});

// ─────────────────────────────────────────────────────────
// PRE-SAVE HOOKS
// ─────────────────────────────────────────────────────────

// Auto-generate order number for new orders
OrderSchema.pre("save", function (next) {
  if (this.isNew && !this.orderNumber) {
    // Format: QD + last 8 chars of timestamp + 4 random chars
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.orderNumber = `QD${timestamp}${random}`;
  }

  // Auto-update timeline timestamps when status changes
  if (this.isModified("status")) {
    const now = new Date();
    const statusTimelineMap = {
      accepted: "acceptedAt",
      preparing: "preparingAt",
      ready: "readyAt",
      rider_assigned: "riderAssignedAt",
      picked_up: "pickedUpAt",
      out_for_delivery: "outForDeliveryAt",
      delivered: "deliveredAt",
      cancelled: "cancelledAt",
    };

    const timelineField = statusTimelineMap[this.status];
    if (timelineField && !this.timeline[timelineField]) {
      this.timeline[timelineField] = now;
    }
  }

  next();
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Get active orders for a customer
OrderSchema.statics.getActiveOrders = async function (customerId) {
  return this.find({
    customerId,
    status: {
      $nin: ["delivered", "cancelled", "refunded"],
    },
  })
    .populate("storeId", "name imageUrl category")
    .sort({ createdAt: -1 });
};

// Get order history with pagination
OrderSchema.statics.getHistory = async function (customerId, page = 1, limit = 10) {
  const skip = (page - 1) * limit;
  return this.find({
    customerId,
    status: { $in: ["delivered", "cancelled", "refunded"] },
  })
    .populate("storeId", "name imageUrl category")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
};

// Generate revenue analytics for a store
OrderSchema.statics.getStoreRevenue = async function (storeId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        storeId: new mongoose.Types.ObjectId(storeId),
        status: "delivered",
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
          day: { $dayOfMonth: "$createdAt" },
        },
        totalRevenue: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 },
        avgOrderValue: { $avg: "$totalAmount" },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
  ]);
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const Order = mongoose.models.Order || mongoose.model("Order", OrderSchema);

export default Order;