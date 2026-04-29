// RiderLocation Model - GPS tracking history for riders
// Stores location pings every 30 seconds while rider is on a delivery
// TTL index auto-deletes records after 24 hours
// Used for fraud detection (no movement, route deviation, GPS spoofing)
// Also powers the live tracking map for customers

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// RIDER LOCATION SCHEMA
// ─────────────────────────────────────────────────────────
const RiderLocationSchema = new Schema(
  {
    // Which rider sent this location ping
    riderId: {
      type: Schema.Types.ObjectId,
      ref: "Rider",
      required: [true, "Rider reference is required"],
      index: true,
    },

    // Which order this location is associated with
    // null means rider is online but not on a delivery
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
      index: true,
    },

    // GeoJSON Point location
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, "Coordinates are required"],
        validate: {
          validator: function (coords) {
            if (coords.length !== 2) return false;
            const [lng, lat] = coords;
            return (
              lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90
            );
          },
          message: "Invalid coordinates",
        },
      },
    },

    // Speed in km/h (for detecting impossible speed = GPS spoofing)
    speed: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Direction in degrees (0-360, 0 = North)
    heading: {
      type: Number,
      default: 0,
      min: 0,
      max: 360,
    },

    // GPS accuracy in meters (higher = less accurate)
    accuracy: {
      type: Number,
      default: null,
    },

    // Battery level of rider's device (for UX warnings)
    batteryLevel: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },

    // Whether rider is in active delivery mode for this ping
    isDelivering: {
      type: Boolean,
      default: false,
    },

    // Timestamp of this location ping
    // Using createdAt from timestamps option for TTL index
  },
  {
    // Automatically adds createdAt (used by TTL index)
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// ─────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────

// Geospatial index for proximity queries
RiderLocationSchema.index({ location: "2dsphere" });

// Most common query: recent locations for a specific rider
RiderLocationSchema.index({ riderId: 1, createdAt: -1 });

// Order-specific location history (for customer tracking)
RiderLocationSchema.index({ orderId: 1, createdAt: -1 });

// TTL index - automatically deletes records after 24 hours
// This keeps the collection small and performant
// MongoDB background job checks this every 60 seconds
RiderLocationSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 86400 } // 24 hours = 86400 seconds
);

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Get recent location history for a rider (last N pings)
RiderLocationSchema.statics.getRecentHistory = async function (
  riderId,
  limit = 20
) {
  return this.find({ riderId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
};

// Get location trail for an order (for replay / audit)
RiderLocationSchema.statics.getOrderTrail = async function (orderId) {
  return this.find({ orderId })
    .sort({ createdAt: 1 }) // Chronological order
    .lean();
};

// Detect if rider has not moved in the last N minutes
// Returns true if fraud detected (no movement)
RiderLocationSchema.statics.detectNoMovement = async function (
  riderId,
  thresholdMinutes = 5
) {
  const since = new Date(Date.now() - thresholdMinutes * 60 * 1000);

  // Get pings from the last N minutes
  const recentPings = await this.find({
    riderId,
    createdAt: { $gte: since },
  })
    .sort({ createdAt: 1 })
    .lean();

  if (recentPings.length < 2) return false;

  // Check if all pings are at approximately the same location
  const first = recentPings[0].location.coordinates;
  const last = recentPings[recentPings.length - 1].location.coordinates;

  // Calculate distance between first and last ping
  const dlng = last[0] - first[0];
  const dlat = last[1] - first[1];
  const distanceDeg = Math.sqrt(dlng * dlng + dlat * dlat);

  // 0.0001 degrees ≈ 11 meters - if distance less than this, no movement
  return distanceDeg < 0.0001;
};

// Detect GPS spoofing based on impossible speed between pings
RiderLocationSchema.statics.detectSpoofing = async function (riderId) {
  // Get last 2 location pings
  const pings = await this.find({ riderId })
    .sort({ createdAt: -1 })
    .limit(2)
    .lean();

  if (pings.length < 2) return false;

  const [latest, previous] = pings;

  // Time difference in hours
  const timeDiffMs = latest.createdAt - previous.createdAt;
  const timeDiffHours = timeDiffMs / 3600000;

  if (timeDiffHours === 0) return false;

  // Distance calculation using Haversine formula
  const [lng1, lat1] = previous.location.coordinates;
  const [lng2, lat2] = latest.location.coordinates;

  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const distanceKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  // Speed in km/h
  const speedKmh = distanceKm / timeDiffHours;

  // If speed > 150 km/h it's physically impossible on delivery vehicle
  return speedKmh > 150;
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const RiderLocation =
  mongoose.models.RiderLocation ||
  mongoose.model("RiderLocation", RiderLocationSchema);

export default RiderLocation;