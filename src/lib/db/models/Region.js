// Region Model - Geographic service areas
// Organizes the platform into city → zone → region hierarchy
// Uses MongoDB 2dsphere index for geospatial queries
// Each region has a manager responsible for that area

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// REGION SCHEMA
// ─────────────────────────────────────────────────────────
const RegionSchema = new Schema(
  {
    // Human-readable name for this region
    name: {
      type: String,
      required: [true, "Region name is required"],
      trim: true,
    },

    // City this region belongs to
    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
    },

    // State for multi-state operations
    state: {
      type: String,
      required: [true, "State is required"],
      trim: true,
    },

    // Operational zone within city (North, South, East, West)
    zone: {
      type: String,
      required: [true, "Zone is required"],
      trim: true,
    },

    // Country for future international expansion
    country: {
      type: String,
      default: "India",
      trim: true,
    },

    // Manager assigned to oversee this region
    managerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Geographic center point for proximity queries
    // Stored as GeoJSON Point for MongoDB 2dsphere index
    centerLocation: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude] - GeoJSON format
        required: [true, "Center coordinates are required"],
        validate: {
          validator: function (coords) {
            // Must have exactly 2 values: [lng, lat]
            if (coords.length !== 2) return false;
            const [lng, lat] = coords;
            return lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90;
          },
          message: "Invalid coordinates format. Must be [longitude, latitude]",
        },
      },
    },

    // Service radius in kilometers
    radiusKm: {
      type: Number,
      default: 5,
      min: [1, "Radius must be at least 1km"],
      max: [50, "Radius cannot exceed 50km"],
    },

    // Whether this region is active and accepting orders
    isActive: {
      type: Boolean,
      default: true,
    },

    // Denormalized counts for quick stats (updated via hooks)
    totalStores: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalRiders: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalOrders: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Operating hours for this region
    operatingHours: {
      opening: { type: String, default: "06:00" },
      closing: { type: String, default: "23:00" },
    },

    // Any special notes or instructions for this region
    notes: {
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

// 2dsphere index required for geospatial queries
// Enables $near, $geoWithin, $geoIntersects queries
RegionSchema.index({ centerLocation: "2dsphere" });

// Compound index for filtering active regions by city/zone
RegionSchema.index({ city: 1, zone: 1 });
RegionSchema.index({ city: 1, isActive: 1 });
RegionSchema.index({ managerId: 1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Readable location string
RegionSchema.virtual("fullLocation").get(function () {
  return `${this.name}, ${this.city}, ${this.state}`;
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Find region containing a given coordinate point
RegionSchema.statics.findByCoordinates = async function (lat, lng) {
  return this.findOne({
    centerLocation: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [lng, lat], // GeoJSON uses [lng, lat] order
        },
        $maxDistance: 50000, // 50km in meters
      },
    },
    isActive: true,
  });
};

// Get all active regions in a city
RegionSchema.statics.findByCity = async function (city) {
  return this.find({ city, isActive: true }).sort({ name: 1 });
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const Region = mongoose.models.Region || mongoose.model("Region", RegionSchema);

export default Region;