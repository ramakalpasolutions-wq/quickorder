// Review Model - Customer ratings and reviews after delivery
// One review per order (unique constraint)
// Updates store and rider average ratings via post-save hook
// Images can be attached to reviews via Cloudinary

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// REVIEW SCHEMA
// ─────────────────────────────────────────────────────────
const ReviewSchema = new Schema(
  {
    // One review per order
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: [true, "Order reference is required"],
      unique: true,
      index: true,
    },

    // Who wrote the review
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer reference is required"],
      index: true,
    },

    // Store being reviewed
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: [true, "Store reference is required"],
      index: true,
    },

    // Rider being reviewed (optional if no rider)
    riderId: {
      type: Schema.Types.ObjectId,
      ref: "Rider",
      default: null,
      index: true,
    },

    // Store rating (mandatory)
    storeRating: {
      type: Number,
      required: [true, "Store rating is required"],
      min: [1, "Rating must be at least 1"],
      max: [5, "Rating cannot exceed 5"],
    },

    // Rider rating (optional)
    riderRating: {
      type: Number,
      min: [1, "Rating must be at least 1"],
      max: [5, "Rating cannot exceed 5"],
      default: null,
    },

    // Text reviews
    storeReview: {
      type: String,
      trim: true,
      maxlength: [500, "Review cannot exceed 500 characters"],
      default: null,
    },
    riderReview: {
      type: String,
      trim: true,
      maxlength: [300, "Review cannot exceed 300 characters"],
      default: null,
    },

    // Cloudinary image URLs attached to review
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (imgs) => imgs.length <= 3,
        message: "Maximum 3 images per review",
      },
    },

    // Whether store owner has responded to this review
    storeResponse: {
      type: String,
      default: null,
      trim: true,
    },
    storeResponseAt: {
      type: Date,
      default: null,
    },

    // Whether this review has been flagged for moderation
    isFlagged: {
      type: Boolean,
      default: false,
    },
    flagReason: {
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
ReviewSchema.index({ storeId: 1, createdAt: -1 });
ReviewSchema.index({ riderId: 1 });
ReviewSchema.index({ customerId: 1 });
ReviewSchema.index({ storeRating: 1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Overall rating average
ReviewSchema.virtual("overallRating").get(function () {
  if (this.riderRating) {
    return ((this.storeRating + this.riderRating) / 2).toFixed(1);
  }
  return this.storeRating?.toFixed(1);
});

// ─────────────────────────────────────────────────────────
// POST-SAVE HOOK
// Automatically update store and rider average ratings
// ─────────────────────────────────────────────────────────
ReviewSchema.post("save", async function () {
  try {
    const Store = mongoose.model("Store");
    const Rider = mongoose.model("Rider");

    // Recalculate store average rating
    const storeStats = await mongoose.model("Review").aggregate([
      { $match: { storeId: this.storeId } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: "$storeRating" },
          totalRatings: { $sum: 1 },
        },
      },
    ]);

    if (storeStats.length > 0) {
      await Store.findByIdAndUpdate(this.storeId, {
        $set: {
          rating: Math.round(storeStats[0].avgRating * 10) / 10,
          totalRatings: storeStats[0].totalRatings,
        },
      });
    }

    // Recalculate rider average rating if rider reviewed
    if (this.riderId && this.riderRating) {
      await Rider.updateRating(this.riderId, this.riderRating);
    }
  } catch (error) {
    console.error("Error updating ratings after review save:", error.message);
  }
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Get paginated reviews for a store
ReviewSchema.statics.getStoreReviews = async function (
  storeId,
  page = 1,
  limit = 10
) {
  const skip = (page - 1) * limit;
  return this.find({ storeId, isFlagged: false })
    .populate("customerId", "name avatarUrl")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const Review =
  mongoose.models.Review || mongoose.model("Review", ReviewSchema);

export default Review;