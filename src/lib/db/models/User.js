/**
 * User Model - Central identity for all platform roles
 * Handles customers, store owners, riders, admins, and support staff
 * Single collection with role-based differentiation
 *
 * Fixed:
 * - Removed duplicate index declarations (unique:true already creates indexes)
 * - Only non-unique fields get explicit schema.index() calls
 */

import mongoose, { Schema } from 'mongoose';

// ─────────────────────────────────────────────────────────
// ADDRESS SUB-SCHEMA
// Embedded in User document for O(1) address lookup
// ─────────────────────────────────────────────────────────
const AddressSchema = new Schema(
  {
    label: {
      type:    String,
      enum:    ['home', 'work', 'other'],
      default: 'home'
    },
    fullAddress: {
      type:     String,
      required: [true, 'Full address is required'],
      trim:     true
    },
    landmark: { type: String, trim: true },
    city:     { type: String, trim: true },
    state:    { type: String, trim: true },
    pincode:  { type: String, trim: true },

    // Geographic coordinates for map display and distance calculation
    lat: { type: Number, min: -90,  max: 90  },
    lng: { type: Number, min: -180, max: 180 },

    // Only one address can be default at a time
    isDefault: { type: Boolean, default: false }
  },
  { _id: true } // Allow individual address updates by _id
);

// ─────────────────────────────────────────────────────────
// MAIN USER SCHEMA
// ─────────────────────────────────────────────────────────
const UserSchema = new Schema(
  {
    name: {
      type:      String,
      required:  [true, 'Name is required'],
      trim:      true,
      minlength: [2,   'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters']
    },

    // unique:true automatically creates a MongoDB index — do NOT add schema.index({ phone: 1 }) again
    phone: {
      type:     String,
      required: [true, 'Phone number is required'],
      unique:   true,
      trim:     true,
      match:    [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit phone number']
    },

    // sparse:true + unique:true = unique only when the field is set (allows multiple null/undefined)
    // unique:true automatically creates an index — do NOT add schema.index({ email: 1 }) again
    email: {
      type:      String,
      sparse:    true,
      unique:    true,
      lowercase: true,
      trim:      true,
      match:     [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
    },

    // Role determines which dashboard and permissions user gets
    role: {
      type: String,
      enum: {
        values: [
          'customer',
          'store_owner',
          'rider',
          'super_admin',
          'national_head',
          'zonal_head',
          'regional_manager',
          'area_manager',
          'support_agent'
        ],
        message: '{VALUE} is not a valid role'
      },
      default: 'customer'
    },

    // Cloudinary image URL for profile picture
    avatarUrl: { type: String, default: null },

    // Account status flags
    isActive:   { type: Boolean, default: true  },
    isVerified: { type: Boolean, default: false },

    // Wallet balance in INR (paise stored, rupees displayed)
    walletBalance: {
      type:    Number,
      default: 0,
      min:     [0, 'Wallet balance cannot be negative']
    },

    // Firebase Cloud Messaging token for push notifications
    fcmToken: { type: String, default: null },

    // Track last login for security and analytics
    lastLoginAt: { type: Date, default: null },

    // Embedded addresses array — max 5 per user
    addresses: {
      type:     [AddressSchema],
      default:  [],
      validate: {
        validator: (addresses) => addresses.length <= 5,
        message:   'Maximum 5 addresses allowed'
      }
    },

    // Stores saved/favourited by this customer
    savedStores: [{ type: Schema.Types.ObjectId, ref: 'Store' }],

    // Referral system
    // unique:true automatically creates an index — do NOT add schema.index({ referralCode: 1 }) again
    referralCode: {
      type:      String,
      unique:    true,
      sparse:    true,
      uppercase: true,
      trim:      true
    },
    referredBy: {
      type:    Schema.Types.ObjectId,
      ref:     'User',
      default: null
    },

    // Password hash (optional — primarily OTP-based auth)
    passwordHash: {
      type:    String,
      default: null,
      select:  false // Never returned in queries unless explicitly selected
    }
  },
  {
    timestamps: true,                       // Adds createdAt + updatedAt
    toJSON:     { virtuals: true },
    toObject:   { virtuals: true }
  }
);

// ─────────────────────────────────────────────────────────
// INDEXES
// Only declare indexes here for fields that do NOT already
// have unique:true in the schema above.
//
// Fields with unique:true that already have auto-indexes:
//   ✅ phone        — unique:true creates index automatically
//   ✅ email        — unique:true + sparse:true creates index automatically
//   ✅ referralCode — unique:true + sparse:true creates index automatically
//
// Only these need explicit schema.index() declarations:
// ─────────────────────────────────────────────────────────
UserSchema.index({ role:      1 });
UserSchema.index({ isActive:  1 });
UserSchema.index({ createdAt: -1 });

// ─────────────────────────────────────────────────────────
// VIRTUAL FIELDS
// Computed properties — not stored in MongoDB
// ─────────────────────────────────────────────────────────

// Returns the user's default address (or first address if none marked default)
UserSchema.virtual('defaultAddress').get(function () {
  if (!this.addresses || this.addresses.length === 0) return null;
  return this.addresses.find((addr) => addr.isDefault) || this.addresses[0];
});

// Returns true if user has any admin-level role
UserSchema.virtual('isAdmin').get(function () {
  return [
    'super_admin',
    'national_head',
    'zonal_head',
    'regional_manager',
    'area_manager'
  ].includes(this.role);
});

// Returns display-friendly role label
UserSchema.virtual('roleLabel').get(function () {
  const labels = {
    customer:         'Customer',
    store_owner:      'Store Owner',
    rider:            'Rider',
    super_admin:      'Super Admin',
    national_head:    'National Head',
    zonal_head:       'Zonal Head',
    regional_manager: 'Regional Manager',
    area_manager:     'Area Manager',
    support_agent:    'Support Agent'
  };
  return labels[this.role] || this.role;
});

// ─────────────────────────────────────────────────────────
// PRE-SAVE MIDDLEWARE
// Runs before every document.save()
// ─────────────────────────────────────────────────────────
UserSchema.pre('save', async function (next) {
  try {
    // ── Auto-generate referral code for new customers ─────────────────────
    if (this.isNew && this.role === 'customer' && !this.referralCode) {
      const chars  = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let   code   = '';
      let   unique = false;
      let   attempts = 0;

      // Retry until unique code found (max 5 attempts)
      while (!unique && attempts < 5) {
        code = '';
        for (let i = 0; i < 8; i++) {
          code += chars[Math.floor(Math.random() * chars.length)];
        }

        // Check uniqueness in DB
        const existing = await mongoose.models.User?.findOne({ referralCode: code });
        if (!existing) unique = true;
        attempts++;
      }

      if (unique) this.referralCode = code;
    }

    // ── Enforce single default address ────────────────────────────────────
    if (this.isModified('addresses') && this.addresses.length > 0) {
      const defaultCount = this.addresses.filter((a) => a.isDefault).length;

      if (defaultCount > 1) {
        // More than one default — keep only the last one
        let foundDefault = false;
        for (let i = this.addresses.length - 1; i >= 0; i--) {
          if (this.addresses[i].isDefault) {
            if (foundDefault) {
              this.addresses[i].isDefault = false;
            } else {
              foundDefault = true;
            }
          }
        }
      } else if (defaultCount === 0) {
        // No default set — make first address the default
        this.addresses[0].isDefault = true;
      }
    }

    next();
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────
// MODEL EXPORT
// mongoose.models.User check prevents OverwriteModelError
// during Next.js hot reloads in development
// ─────────────────────────────────────────────────────────
const User = mongoose.models.User || mongoose.model('User', UserSchema);

export default User;