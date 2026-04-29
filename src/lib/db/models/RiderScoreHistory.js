// RiderScoreHistory Model - Audit log of all score changes
// Every positive/negative scoring event creates a record here
// Used for transparency, dispute resolution, and trend analysis
// Riders can see why their score changed in their profile

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// SCORE EVENT DEFINITIONS
// Points awarded or deducted for each event type
// ─────────────────────────────────────────────────────────
export const SCORE_EVENTS = {
  on_time_delivery: +5,          // Delivered before ETA
  late_delivery: -5,             // Delivered after ETA
  five_star_rating: +3,          // Customer gave 5 stars
  low_rating: -10,               // Customer gave 1-2 stars
  customer_complaint: -10,       // Customer filed a complaint
  fraud_detected: -15,           // Fraud confirmed by admin
  cancellation_after_accept: -8, // Cancelled after accepting order
  perfect_week: +10,             // All deliveries on time for a week
  high_acceptance_rate: +8,      // 95%+ acceptance rate maintained
  gps_spoofing: -20,             // GPS manipulation detected
  no_movement: -5,               // Stopped moving during delivery
  route_deviation: -5,           // Significant route deviation
  manual_adjustment: 0,          // Admin manual score change
};

// ─────────────────────────────────────────────────────────
// SCORE HISTORY SCHEMA
// ─────────────────────────────────────────────────────────
const RiderScoreHistorySchema = new Schema(
  {
    // Which rider this score event belongs to
    riderId: {
      type: Schema.Types.ObjectId,
      ref: "Rider",
      required: [true, "Rider reference is required"],
      index: true,
    },

    // Type of event that triggered the score change
    event: {
      type: String,
      enum: {
        values: Object.keys(SCORE_EVENTS),
        message: "{VALUE} is not a valid score event",
      },
      required: [true, "Event type is required"],
    },

    // Points added (positive) or deducted (negative)
    points: {
      type: Number,
      required: [true, "Points value is required"],
    },

    // Human-readable explanation shown to rider
    reason: {
      type: String,
      trim: true,
      default: null,
    },

    // Score value before this event
    scoreBefore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    // Score value after this event
    scoreAfter: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    // Related order (if event is order-specific)
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },

    // Admin who made manual adjustment (if applicable)
    adjustedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Whether rider has acknowledged this event
    isAcknowledged: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// ─────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────

// Most common query: score history for a specific rider
RiderScoreHistorySchema.index({ riderId: 1, createdAt: -1 });

// Event type analytics
RiderScoreHistorySchema.index({ event: 1, createdAt: -1 });

// Order-specific score events
RiderScoreHistorySchema.index({ orderId: 1 });

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Create a score history entry and update rider score atomically
RiderScoreHistorySchema.statics.recordEvent = async function (
  riderId,
  event,
  orderId = null,
  customReason = null,
  adjustedBy = null
) {
  const Rider = mongoose.model("Rider");

  // Get current score
  const rider = await Rider.findById(riderId).select("score");
  if (!rider) throw new Error("Rider not found");

  const points = SCORE_EVENTS[event] || 0;
  const scoreBefore = rider.score;

  // Clamp score between 0 and 100
  const scoreAfter = Math.min(100, Math.max(0, scoreBefore + points));

  // Create history record
  const historyEntry = await this.create({
    riderId,
    event,
    points,
    reason: customReason || getDefaultReason(event),
    scoreBefore,
    scoreAfter,
    orderId,
    adjustedBy,
  });

  // Update rider's current score
  await Rider.findByIdAndUpdate(riderId, {
    $set: { score: scoreAfter },
  });

  return { historyEntry, scoreBefore, scoreAfter, points };
};

// Get score trend for a rider over a time period
RiderScoreHistorySchema.statics.getScoreTrend = async function (
  riderId,
  days = 30
) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  return this.aggregate([
    {
      $match: {
        riderId: new mongoose.Types.ObjectId(riderId),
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
        dailyPoints: { $sum: "$points" },
        events: { $push: "$event" },
        finalScore: { $last: "$scoreAfter" },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
  ]);
};

// Get summary of positive vs negative events
RiderScoreHistorySchema.statics.getEventSummary = async function (riderId) {
  return this.aggregate([
    { $match: { riderId: new mongoose.Types.ObjectId(riderId) } },
    {
      $group: {
        _id: "$event",
        count: { $sum: 1 },
        totalPoints: { $sum: "$points" },
      },
    },
    { $sort: { count: -1 } },
  ]);
};

// ─────────────────────────────────────────────────────────
// HELPER FUNCTION
// ─────────────────────────────────────────────────────────

function getDefaultReason(event) {
  const reasons = {
    on_time_delivery: "Order delivered on time. Great job!",
    late_delivery: "Order was delivered late. Please improve.",
    five_star_rating: "Customer gave you a 5-star rating!",
    low_rating: "Customer gave a low rating. Focus on service quality.",
    customer_complaint: "A customer complaint was filed against you.",
    fraud_detected: "Fraudulent activity was detected and confirmed.",
    cancellation_after_accept: "You cancelled an order after accepting it.",
    perfect_week: "Perfect delivery week! All orders delivered on time.",
    high_acceptance_rate: "Excellent acceptance rate maintained this week.",
    gps_spoofing: "GPS manipulation detected in your recent delivery.",
    no_movement: "No movement detected during an active delivery.",
    route_deviation: "Significant route deviation detected.",
    manual_adjustment: "Score manually adjusted by admin.",
  };
  return reasons[event] || "Score updated.";
}

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const RiderScoreHistory =
  mongoose.models.RiderScoreHistory ||
  mongoose.model("RiderScoreHistory", RiderScoreHistorySchema);

export default RiderScoreHistory;