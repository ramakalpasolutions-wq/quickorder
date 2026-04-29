// Incentive Model - Target-based reward programs
// Creates gamified daily/weekly/monthly challenges for riders and stores
// e.g., "Complete 10 deliveries today and earn ₹100 bonus"
// Progress tracked per user within the incentive document

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// PROGRESS TRACKING SUB-SCHEMA
// Tracks each participant's progress toward the incentive goal
// ─────────────────────────────────────────────────────────
const ProgressSchema = new Schema(
  {
    // User or Rider participating
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Current progress value (e.g., 7 out of 10 deliveries)
    currentValue: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Whether the target has been achieved
    isCompleted: {
      type: Boolean,
      default: false,
    },

    // When target was completed
    completedAt: {
      type: Date,
      default: null,
    },

    // Whether the reward has been paid out
    rewardPaid: {
      type: Boolean,
      default: false,
    },

    // Which period this progress is for
    periodDate: {
      type: Date,
      required: true,
    },
  },
  { _id: true }
);

// ─────────────────────────────────────────────────────────
// MAIN INCENTIVE SCHEMA
// ─────────────────────────────────────────────────────────
const IncentiveSchema = new Schema(
  {
    // Display name of this incentive program
    name: {
      type: String,
      required: [true, "Incentive name is required"],
      trim: true,
    },

    // Detailed description shown to participants
    description: {
      type: String,
      trim: true,
      default: null,
    },

    // Who this incentive targets
    targetType: {
      type: String,
      enum: {
        values: ["rider", "store"],
        message: "{VALUE} is not a valid target type",
      },
      required: [true, "Target type is required"],
    },

    // What metric is being tracked
    conditionType: {
      type: String,
      enum: {
        values: ["deliveries", "revenue", "rating", "acceptance_rate"],
        message: "{VALUE} is not a valid condition type",
      },
      required: [true, "Condition type is required"],
    },

    // Target value to reach (e.g., 10 deliveries)
    conditionValue: {
      type: Number,
      required: [true, "Condition value is required"],
      min: [1, "Condition value must be at least 1"],
    },

    // Reward amount in INR when target is achieved
    rewardAmount: {
      type: Number,
      required: [true, "Reward amount is required"],
      min: [1, "Reward must be at least ₹1"],
    },

    // How often this incentive resets
    periodType: {
      type: String,
      enum: ["daily", "weekly", "monthly"],
      default: "daily",
    },

    // Date range for this incentive (null = indefinite)
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },

    // Whether this incentive is currently active
    isActive: {
      type: Boolean,
      default: true,
    },

    // Emoji icon for the incentive card
    icon: {
      type: String,
      default: "🎯",
    },

    // Progress records for all participants
    progress: {
      type: [ProgressSchema],
      default: [],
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
IncentiveSchema.index({ targetType: 1, isActive: 1 });
IncentiveSchema.index({ "progress.userId": 1 });
IncentiveSchema.index({ endDate: 1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Whether incentive is still within valid date range
IncentiveSchema.virtual("isCurrentlyActive").get(function () {
  if (!this.isActive) return false;
  const now = new Date();
  if (this.startDate && now < this.startDate) return false;
  if (this.endDate && now > this.endDate) return false;
  return true;
});

// ─────────────────────────────────────────────────────────
// INSTANCE METHODS
// ─────────────────────────────────────────────────────────

// Get progress for a specific user
IncentiveSchema.methods.getUserProgress = function (userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return this.progress.find(
    (p) =>
      p.userId.toString() === userId.toString() &&
      p.periodDate.toDateString() === today.toDateString()
  );
};

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Update progress for a user and check if target reached
IncentiveSchema.statics.updateProgress = async function (
  incentiveId,
  userId,
  incrementValue = 1
) {
  const incentive = await this.findById(incentiveId);
  if (!incentive || !incentive.isCurrentlyActive) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Find existing progress for today
  const existingIndex = incentive.progress.findIndex(
    (p) =>
      p.userId.toString() === userId.toString() &&
      p.periodDate.toDateString() === today.toDateString()
  );

  if (existingIndex >= 0) {
    // Update existing progress
    incentive.progress[existingIndex].currentValue += incrementValue;

    // Check if target reached
    if (
      incentive.progress[existingIndex].currentValue >=
        incentive.conditionValue &&
      !incentive.progress[existingIndex].isCompleted
    ) {
      incentive.progress[existingIndex].isCompleted = true;
      incentive.progress[existingIndex].completedAt = new Date();
    }
  } else {
    // Create new progress entry for today
    const newValue = incrementValue;
    incentive.progress.push({
      userId,
      currentValue: newValue,
      isCompleted: newValue >= incentive.conditionValue,
      completedAt:
        newValue >= incentive.conditionValue ? new Date() : null,
      periodDate: today,
    });
  }

  await incentive.save();
  return incentive;
};

// Get active incentives for a target type
IncentiveSchema.statics.getActiveForType = async function (targetType) {
  const now = new Date();
  return this.find({
    targetType,
    isActive: true,
    $or: [
      { endDate: null },
      { endDate: { $gte: now } },
    ],
  });
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const Incentive =
  mongoose.models.Incentive || mongoose.model("Incentive", IncentiveSchema);

export default Incentive;