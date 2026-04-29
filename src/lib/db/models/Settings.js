// Settings Model - Platform-wide configuration store
// Key-value store for dynamic settings that can be changed without deploy
// Categories: delivery, payment, commission, notifications, rider, general
// Cached in Redis with 10-minute TTL for performance

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// SETTINGS SCHEMA
// ─────────────────────────────────────────────────────────
const SettingsSchema = new Schema(
  {
    // Unique key identifier (e.g., "base_delivery_fee")
    key: {
      type: String,
      unique: true,
      required: [true, "Settings key is required"],
      trim: true,
      lowercase: true,
    },

    // The actual value (type-safe using the 'type' field)
    value: {
      type: Schema.Types.Mixed,
      required: [true, "Settings value is required"],
    },

    // Data type for proper casting when retrieved
    type: {
      type: String,
      enum: ["string", "number", "boolean", "object", "array"],
      default: "string",
    },

    // Grouping for admin settings UI
    category: {
      type: String,
      enum: {
        values: [
          "delivery",
          "payment",
          "commission",
          "notifications",
          "rider",
          "general",
          "fraud",
        ],
        message: "{VALUE} is not a valid category",
      },
      required: [true, "Category is required"],
    },

    // Human-readable label for admin UI
    label: {
      type: String,
      trim: true,
      default: null,
    },

    // Explanation of what this setting does
    description: {
      type: String,
      trim: true,
      default: null,
    },

    // Whether this setting can be modified via admin UI
    isEditable: {
      type: Boolean,
      default: true,
    },

    // Min/max constraints for number type settings
    minValue: {
      type: Number,
      default: null,
    },
    maxValue: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ─────────────────────────────────────────────────────────
// INDEXES
// ─────────────────────────────────────────────────────────
SettingsSchema.index({ key: 1 });
SettingsSchema.index({ category: 1 });

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Get a single setting value by key
SettingsSchema.statics.getValue = async function (key, defaultValue = null) {
  const setting = await this.findOne({ key }).lean();
  if (!setting) return defaultValue;
  return setting.value;
};

// Get all settings as a flat key-value object
SettingsSchema.statics.getAllAsObject = async function () {
  const settings = await this.find({}).lean();
  return settings.reduce((obj, setting) => {
    obj[setting.key] = setting.value;
    return obj;
  }, {});
};

// Get settings by category
SettingsSchema.statics.getByCategory = async function (category) {
  return this.find({ category }).lean();
};

// Update a setting value with validation
SettingsSchema.statics.updateValue = async function (key, value) {
  const setting = await this.findOne({ key });
  if (!setting) throw new Error(`Setting '${key}' not found`);
  if (!setting.isEditable) throw new Error(`Setting '${key}' is not editable`);

  // Validate number constraints
  if (setting.type === "number") {
    if (setting.minValue !== null && value < setting.minValue) {
      throw new Error(`Value must be at least ${setting.minValue}`);
    }
    if (setting.maxValue !== null && value > setting.maxValue) {
      throw new Error(`Value cannot exceed ${setting.maxValue}`);
    }
  }

  setting.value = value;
  await setting.save();
  return setting;
};

// Seed default settings (run once on first deploy)
SettingsSchema.statics.seedDefaults = async function () {
  const defaults = [
    // ── Delivery Settings ──
    {
      key: "base_delivery_fee",
      value: 20,
      type: "number",
      category: "delivery",
      label: "Base Delivery Fee (₹)",
      description: "Fixed fee charged for every delivery",
      minValue: 0,
      maxValue: 200,
    },
    {
      key: "per_km_rate",
      value: 5,
      type: "number",
      category: "delivery",
      label: "Per KM Rate (₹)",
      description: "Additional charge per kilometer of delivery distance",
      minValue: 0,
      maxValue: 50,
    },
    {
      key: "platform_fee",
      value: 5,
      type: "number",
      category: "payment",
      label: "Platform Fee (₹)",
      description: "Fixed platform convenience fee per order",
      minValue: 0,
      maxValue: 50,
    },
    {
      key: "max_delivery_radius_km",
      value: 10,
      type: "number",
      category: "delivery",
      label: "Max Delivery Radius (KM)",
      description: "Maximum distance for delivery from store",
      minValue: 1,
      maxValue: 50,
    },
    {
      key: "surge_multiplier",
      value: 1.5,
      type: "number",
      category: "delivery",
      label: "Surge Price Multiplier",
      description: "Fee multiplier during peak hours",
      minValue: 1,
      maxValue: 5,
    },

    // ── Commission Settings ──
    {
      key: "food_commission",
      value: 20,
      type: "number",
      category: "commission",
      label: "Food Commission (%)",
      description: "Platform commission on food orders",
      minValue: 0,
      maxValue: 40,
    },
    {
      key: "grocery_commission",
      value: 15,
      type: "number",
      category: "commission",
      label: "Grocery Commission (%)",
      description: "Platform commission on grocery orders",
      minValue: 0,
      maxValue: 40,
    },
    {
      key: "pharmacy_commission",
      value: 12,
      type: "number",
      category: "commission",
      label: "Pharmacy Commission (%)",
      description: "Platform commission on pharmacy orders",
      minValue: 0,
      maxValue: 40,
    },
    {
      key: "courier_commission",
      value: 18,
      type: "number",
      category: "commission",
      label: "Courier Commission (%)",
      description: "Platform commission on courier orders",
      minValue: 0,
      maxValue: 40,
    },

    // ── OTP Settings ──
    {
      key: "otp_expiry_seconds",
      value: 60,
      type: "number",
      category: "general",
      label: "OTP Expiry (seconds)",
      description: "How long an OTP is valid before expiring",
      minValue: 30,
      maxValue: 300,
    },
    {
      key: "max_otp_attempts",
      value: 3,
      type: "number",
      category: "general",
      label: "Max OTP Attempts",
      description: "Maximum verification attempts before lockout",
      minValue: 1,
      maxValue: 10,
    },

    // ── Rider Settings ──
    {
      key: "rider_search_radius_km",
      value: 3,
      type: "number",
      category: "rider",
      label: "Rider Search Radius (KM)",
      description: "Initial radius to search for available riders",
      minValue: 1,
      maxValue: 10,
    },
    {
      key: "auto_assign_timeout_seconds",
      value: 30,
      type: "number",
      category: "rider",
      label: "Auto-Assign Timeout (seconds)",
      description: "Time to wait for rider acceptance before reassigning",
      minValue: 15,
      maxValue: 120,
    },
    {
      key: "min_rider_score",
      value: 40,
      type: "number",
      category: "rider",
      label: "Minimum Rider Score",
      description: "Score threshold below which rider is auto-suspended",
      minValue: 0,
      maxValue: 100,
    },
    {
      key: "base_rider_pay",
      value: 30,
      type: "number",
      category: "rider",
      label: "Base Rider Pay (₹)",
      description: "Base pay per delivery for riders",
      minValue: 10,
      maxValue: 200,
    },
    {
      key: "per_km_rider_rate",
      value: 8,
      type: "number",
      category: "rider",
      label: "Per KM Rider Rate (₹)",
      description: "Distance-based pay per km for riders",
      minValue: 1,
      maxValue: 30,
    },

    // ── Fraud Settings ──
    {
      key: "fraud_no_movement_minutes",
      value: 5,
      type: "number",
      category: "fraud",
      label: "No Movement Threshold (minutes)",
      description: "Minutes without movement before fraud alert",
      minValue: 2,
      maxValue: 30,
    },
    {
      key: "fraud_max_speed_kmh",
      value: 150,
      type: "number",
      category: "fraud",
      label: "Max Allowed Speed (km/h)",
      description: "Speed above this triggers GPS spoofing alert",
      minValue: 50,
      maxValue: 300,
    },
  ];

  // Use upsert to avoid duplicate key errors on re-seed
  for (const setting of defaults) {
    await this.findOneAndUpdate(
      { key: setting.key },
      { $setOnInsert: setting },
      { upsert: true, new: true }
    );
  }

  console.log(`✅ Seeded ${defaults.length} default settings`);
  return defaults.length;
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const Settings =
  mongoose.models.Settings || mongoose.model("Settings", SettingsSchema);

export default Settings;