// Product Model - Items sold in stores
// Supports all categories: food items, groceries, medicines, parcels
// Full-text search enabled via text index
// Weight and dimensions for vehicle assignment algorithm

import mongoose, { Schema } from "mongoose";

// ─────────────────────────────────────────────────────────
// DIMENSIONS SUB-SCHEMA
// Used for vehicle assignment based on package volume
// ─────────────────────────────────────────────────────────
const DimensionsSchema = new Schema(
  {
    lengthCm: { type: Number, default: 10, min: 0 },
    widthCm: { type: Number, default: 10, min: 0 },
    heightCm: { type: Number, default: 10, min: 0 },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────
// MAIN PRODUCT SCHEMA
// ─────────────────────────────────────────────────────────
const ProductSchema = new Schema(
  {
    // Which store this product belongs to
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: [true, "Store reference is required"],
      index: true,
    },

    // Product display name
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: [200, "Product name cannot exceed 200 characters"],
    },

    // Detailed description for product page
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },

    // Product category within the store
    // (e.g., 'burgers', 'pizza', 'dairy', 'medicines')
    category: {
      type: String,
      required: [true, "Product category is required"],
      trim: true,
      lowercase: true,
    },

    // Cloudinary image URL
    imageUrl: {
      type: String,
      default: null,
    },

    // Emoji fallback when no image is available
    // Used throughout the UI for fast loading
    imageEmoji: {
      type: String,
      default: "📦",
    },

    // Selling price (what customer pays)
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },

    // MRP (Maximum Retail Price) for showing discount
    mrp: {
      type: Number,
      min: 0,
      default: null,
    },

    // ── Physical properties for delivery logistics ──

    // Weight in kilograms (critical for vehicle assignment)
    weightKg: {
      type: Number,
      required: [true, "Weight is required for vehicle assignment"],
      default: 0.5,
      min: [0.001, "Weight must be greater than 0"],
    },

    // Dimensions for volume-based vehicle upgrade
    dimensions: {
      type: DimensionsSchema,
      default: () => ({}),
    },

    // ── Inventory Management ──

    // Current stock quantity
    stockQty: {
      type: Number,
      default: 100,
      min: 0,
    },

    // Alert threshold - trigger notification when stock falls below this
    minStockAlert: {
      type: Number,
      default: 5,
      min: 0,
    },

    // ── Display flags ──

    // Can customers order this right now?
    isAvailable: {
      type: Boolean,
      default: true,
    },

    // Veg/non-veg indicator (important for food category)
    isVeg: {
      type: Boolean,
      default: true,
    },

    // Featured products shown at top of store listing
    isFeatured: {
      type: Boolean,
      default: false,
    },

    // ── Analytics ──

    // Total units sold (for popularity ranking)
    totalSold: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Manual ordering within category
    sortOrder: {
      type: Number,
      default: 0,
    },

    // Additional nutritional or product tags
    tags: {
      type: [String],
      default: [],
    },

    // For food: allergen information
    allergens: {
      type: [String],
      default: [],
    },

    // Whether item is fragile (affects vehicle assignment)
    isFragile: {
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

// Most common query: products for a store in a category
ProductSchema.index({ storeId: 1, category: 1 });

// Filter available products in a store
ProductSchema.index({ storeId: 1, isAvailable: 1 });

// Featured products query
ProductSchema.index({ storeId: 1, isFeatured: 1, sortOrder: 1 });

// Full-text search across name and description
// Enables $text queries for search functionality
ProductSchema.index({ name: "text", description: "text" });

// Low stock alerts
ProductSchema.index({ storeId: 1, stockQty: 1, minStockAlert: 1 });

// Best sellers
ProductSchema.index({ totalSold: -1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// ─────────────────────────────────────────────────────────

// Calculate discount percentage if MRP is set
ProductSchema.virtual("discountPercent").get(function () {
  if (!this.mrp || this.mrp <= this.price) return 0;
  return Math.round(((this.mrp - this.price) / this.mrp) * 100);
});

// Calculate total volume in cubic centimeters
ProductSchema.virtual("volumeCm3").get(function () {
  const d = this.dimensions;
  return d.lengthCm * d.widthCm * d.heightCm;
});

// Whether stock is below minimum alert threshold
ProductSchema.virtual("isLowStock").get(function () {
  return this.stockQty <= this.minStockAlert && this.stockQty > 0;
});

// Whether item is out of stock
ProductSchema.virtual("isOutOfStock").get(function () {
  return this.stockQty === 0;
});

// ─────────────────────────────────────────────────────────
// PRE-SAVE HOOKS
// ─────────────────────────────────────────────────────────

// Auto-set unavailable if out of stock
ProductSchema.pre("save", function (next) {
  if (this.isModified("stockQty") && this.stockQty === 0) {
    this.isAvailable = false;
  }
  // Validate MRP >= price
  if (this.mrp && this.mrp < this.price) {
    next(new Error("MRP must be greater than or equal to selling price"));
    return;
  }
  next();
});

// ─────────────────────────────────────────────────────────
// STATIC METHODS
// ─────────────────────────────────────────────────────────

// Get all products grouped by category for a store
ProductSchema.statics.getGroupedByCategory = async function (storeId) {
  return this.aggregate([
    {
      $match: {
        storeId: new mongoose.Types.ObjectId(storeId),
        isAvailable: true,
      },
    },
    {
      $sort: { sortOrder: 1, name: 1 },
    },
    {
      $group: {
        _id: "$category",
        products: { $push: "$$ROOT" },
        count: { $sum: 1 },
      },
    },
    {
      $sort: { _id: 1 },
    },
  ]);
};

// Search products by text query
ProductSchema.statics.searchProducts = async function (query, storeId = null) {
  const filter = { $text: { $search: query }, isAvailable: true };
  if (storeId) filter.storeId = storeId;

  return this.find(filter, { score: { $meta: "textScore" } })
    .sort({ score: { $meta: "textScore" } })
    .limit(20);
};

// Get low stock products for a store
ProductSchema.statics.getLowStock = async function (storeId) {
  return this.find({
    storeId,
    $expr: { $lte: ["$stockQty", "$minStockAlert"] },
    isAvailable: true,
  }).sort({ stockQty: 1 });
};

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// ─────────────────────────────────────────────────────────
const Product =
  mongoose.models.Product || mongoose.model("Product", ProductSchema);

export default Product;