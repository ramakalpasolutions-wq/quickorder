// FraudAlert Model - Fraud detection records for riders
// Created automatically by the fraud detection system
// Also supports manual flagging by admins
// Linked to rider scoring system for automatic score deduction

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// FRAUD ALERT SCHEMA
// ─────────────────────────────────────────────────────────
const FraudAlertSchema = new Schema(
  {
    // Rider who triggered the fraud alert
    riderId: {
      type: Schema.Types.ObjectId,
      ref: "Rider",
      required: [true, "Rider reference is required"],
      index: true,
    },

    // Associated order (if fraud occurred during a delivery)
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },

    // Type of fraudulent activity detected
    type: {
      type: String,
      enum: {
        values: [
          "no_movement",         // Rider not moving during active delivery
          "gps_spoofing",        // Impossible GPS coordinates detected
          "route_deviation",     // Major deviation from optimal route
          "high_cancellation",   // Abnormally high cancellation rate
          "suspicious_activity", // Manual flag by admin
          "fake_delivery",       // Marked delivered but customer didn't receive
          "multiple_accounts",   // Using multiple rider accounts
        ],
        message: "{VALUE} is not a valid fraud type",
      },
      required: [true, "Fraud type is required"],
    },

    // Detailed description of what was detected
    description: {
      type: String,
      trim: true,
      default: null,
    },

    // Location where fraud was detected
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

    // How severe this alert is
    severity: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },

    // Automated detection data (raw evidence)
    evidence: {
      type: Schema.Types.Mixed,
      default: null,
    },

    // Whether an admin has reviewed and resolved this
    isResolved: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Admin who resolved it
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },

    // What action was taken (warning, suspension, etc.)
    actionTaken: {
      type: String,
      enum: [
        "warning_issued",
        "score_deducted",
        "suspended",
        "dismissed",
        "under_review",
        null,
      ],
      default: null,
    },

    // Notes from admin review
    adminNotes: {
      type: String,
      default: null,
      trim: true,
    },

    // Whether rider was notified about this alert
    isRiderNotified: {
      type: Boolean,
      default: false,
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
FraudAlertSchema.index({ riderId: 1, createdAt: -1 });
FraudAlertSchema.index({ isResolved: 1, severity: -1 });
FraudAlertSchema.index({ type: 1 });
FraudAlertSchema.index({ orderId: 1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// How long this alert has been open
FraudAlertSchema.virtual("ageHours").get(function () {
  if (this.isResolved) return 0;
  return Math.floor((Date.now() - this.createdAt) / 3600000);
});

// ─────────────────────────────────────────────────────────
// POST-SAVE HOOK
// Auto-deduct score when fraud alert is created
// ─────────────────────────────────────────────────────────
FraudAlertSchema.post("save", async function () {
  // Only process new, unresolved alerts
  if (!this.isNew) return;

  try {
    const RiderScoreHistory = mongoose.model("RiderScoreHistory");

    // Map fraud type to score event
    const fraudToEvent = {
      no_movement: "no_movement",
      gps_spoofing: "gps_spoofing",
      route_deviation: "route_deviation",
      high_cancellation: "cancellation_after_accept",
      suspicious_activity: "fraud_detected",
      fake_delivery: "fraud_detected",
    };

    const event = fraudToEvent[this.type];
    if (event) {
      await RiderScoreHistory.recordEvent(
        this.riderId,
        event,
        this.orderId,
        `Fraud detected: ${this.type}`
      );
    }

    // Increment fraud flag count on rider
    await mongoose.model("Rider").findByIdAndUpdate(this.riderId, {
      $inc: { fraudFlags: 1 },
    });
  } catch (error) {
    console.error("Error processing fraud alert:", error.message);
  }
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Get all unresolved high-severity alerts
FraudAlertSchema.statics.getActiveAlerts = async function () {
  return this.find({ isResolved: false })
    .populate("riderId", "userId vehicleType score")
    .populate("orderId", "orderNumber")
    .sort({ severity: -1, createdAt: -1 })
    .lean();
};

// Get fraud history for a specific rider
FraudAlertSchema.statics.getRiderHistory = async function (riderId) {
  return this.find({ riderId })
    .sort({ createdAt: -1 })
    .lean();
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const FraudAlert =
  mongoose.models.FraudAlert ||
  mongoose.model("FraudAlert", FraudAlertSchema);

export default FraudAlert;