// OTP Verification Model
// Stores one-time passwords for phone verification
// TTL index auto-deletes expired OTPs from the database
// Tracks attempts to prevent brute-force attacks

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// OTP SCHEMA
// ─────────────────────────────────────────────────────────
const OtpSchema = new Schema(
  {
    // Phone number this OTP was sent to
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      index: true,
    },

    // The actual OTP code (hashed in production)
    otp: {
      type: String,
      required: [true, "OTP is required"],
    },

    // Number of verification attempts (max 3 before lockout)
    attempts: {
      type: Number,
      default: 0,
      min: 0,
      max: 10, // Safety cap
    },

    // Whether this OTP has been used (prevent replay attacks)
    isUsed: {
      type: Boolean,
      default: false,
    },

    // Expiry time - MongoDB TTL index removes document after this date
    expiresAt: {
      type: Date,
      required: [true, "Expiry date is required"],
    },

    // Device/browser identifier for security
    deviceInfo: {
      type: String,
      default: null,
    },

    // IP address of the request (for rate limiting and fraud detection)
    ipAddress: {
      type: String,
      default: null,
    },
  },
  {
    // Automatically add createdAt and updatedAt
    timestamps: true,
  }
);

// ─────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────

// Fast lookup by phone number
OtpSchema.index({ phone: 1 });

// TTL index - MongoDB automatically deletes documents
// when expiresAt time is reached (no cron job needed)
OtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Compound index for finding active OTPs for a phone
OtpSchema.index({ phone: 1, isUsed: 1, expiresAt: 1 });

// ─────────────────────────────────────────────────────────
// INSTANCE METHODS
// ─────────────────────────────────────────────────────────

// Check if OTP is still valid
OtpSchema.methods.isValid = function () {
  return !this.isUsed && new Date() < this.expiresAt && this.attempts < 3;
};

// Check if OTP has expired
OtpSchema.methods.isExpired = function () {
  return new Date() > this.expiresAt;
};

// Increment attempt counter and check if locked out
OtpSchema.methods.incrementAttempt = async function () {
  this.attempts += 1;
  await this.save();
  return this.attempts >= 3; // Returns true if locked out
};

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// Called on the model directly: OtpVerification.findLatest()
// ─────────────────────────────────────────────────────────

// Find the most recent active OTP for a phone number
OtpSchema.statics.findLatestForPhone = async function (phone) {
  return this.findOne({
    phone,
    isUsed: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });
};

// Invalidate all previous OTPs for a phone (when new one is sent)
OtpSchema.statics.invalidateAll = async function (phone) {
  return this.updateMany({ phone, isUsed: false }, { $set: { isUsed: true } });
};

// Count recent OTP requests (for rate limiting)
OtpSchema.statics.countRecentRequests = async function (phone, windowMs = 3600000) {
  const since = new Date(Date.now() - windowMs);
  return this.countDocuments({
    phone,
    createdAt: { $gte: since },
  });
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const OtpVerification =
  mongoose.models.OtpVerification ||
  mongoose.model("OtpVerification", OtpSchema);

export default OtpVerification;