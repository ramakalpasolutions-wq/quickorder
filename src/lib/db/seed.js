/**
 * Complete Database Seed File
 * Run with: npm run seed
 * Seeds all collections with realistic demo data
 * OTP for ALL demo accounts: 123456
 */

// ─── Load .env.local manually ─────────────────────────────────────────────────
// We parse .env.local ourselves because dotenv may not handle Next.js format
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Walk up to project root (seed.js is at src/lib/db/seed.js = 3 levels up)
const projectRoot = resolve(__dirname, '..', '..', '..');

// Parse .env.local file manually
try {
  const envPath = resolve(projectRoot, '.env.local');
  const envFile = readFileSync(envPath, 'utf8');
  
  envFile.split('\n').forEach(line => {
    // Skip comments and empty lines
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    
    // Find first = sign
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) return;
    
    const key = trimmed.substring(0, eqIndex).trim();
    let value = trimmed.substring(eqIndex + 1).trim();
    
    // Remove surrounding quotes (single or double)
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    
    // Only set if not already in environment
    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  });
  
  console.log('✅ Environment loaded from .env.local');
  console.log(`   MongoDB URI: ${process.env.MONGODB_URI ? process.env.MONGODB_URI.substring(0, 50) + '...' : 'NOT FOUND'}`);
  console.log(`   DB Name: ${process.env.MONGODB_DB_NAME || 'hyperlocal_delivery'}\n`);
} catch (err) {
  console.error('❌ Failed to load .env.local:', err.message);
  console.log('   Make sure .env.local exists in project root\n');
  process.exit(1);
}

import mongoose from 'mongoose';

const { Schema } = mongoose;

// ─── Connect to MongoDB ────────────────────────────────────────────────────────
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  
  if (!uri) {
    console.error('❌ MONGODB_URI not found in environment');
    console.error('   Check your .env.local file');
    process.exit(1);
  }

  // Extract DB name from URI or use env variable
  // The URI already has the DB name after the host
  const dbName = process.env.MONGODB_DB_NAME || 'hyperlocal_delivery';
  
  try {
    console.log(`🔌 Connecting to MongoDB...`);
    console.log(`   Database: ${dbName}`);
    
    await mongoose.connect(uri, {
      dbName: dbName,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });
    
    console.log(`✅ MongoDB connected successfully!`);
    console.log(`   Host: ${mongoose.connection.host}`);
    console.log(`   Database: ${mongoose.connection.name}\n`);
  } catch (error) {
    console.error('❌ MongoDB connection failed!');
    console.error(`   Error: ${error.message}`);
    console.error('\n💡 Troubleshooting:');
    console.error('   1. Check MONGODB_URI in .env.local');
    console.error('   2. Whitelist your IP in MongoDB Atlas Network Access');
    console.error('   3. Verify username and password are correct');
    console.error('   4. Make sure cluster is running on Atlas');
    process.exit(1);
  }
}

// ─── Schema Definitions ────────────────────────────────────────────────────────
// All schemas defined inline so seed.js is completely self-contained

const UserSchema = new Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, sparse: true, unique: true, lowercase: true },
  role: {
    type: String,
    enum: ['customer','store_owner','rider','super_admin','national_head',
           'zonal_head','regional_manager','area_manager','support_agent'],
    default: 'customer'
  },
  avatarUrl: String,
  isActive: { type: Boolean, default: true },
  isVerified: { type: Boolean, default: true },
  walletBalance: { type: Number, default: 0 },
  fcmToken: String,
  lastLoginAt: Date,
  addresses: [{
    label: { type: String, enum: ['home','work','other'], default: 'home' },
    fullAddress: { type: String, required: true },
    landmark: String,
    city: String,
    state: String,
    pincode: String,
    lat: Number,
    lng: Number,
    isDefault: { type: Boolean, default: false }
  }],
  savedStores: [{ type: Schema.Types.ObjectId, ref: 'Store' }],
  referralCode: { type: String, unique: true, sparse: true },
  referredBy: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

const RegionSchema = new Schema({
  name: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  zone: { type: String, required: true },
  country: { type: String, default: 'India' },
  managerId: { type: Schema.Types.ObjectId, ref: 'User' },
  centerLocation: {
    type: { type: String, default: 'Point' },
    coordinates: [Number]
  },
  radiusKm: { type: Number, default: 5 },
  isActive: { type: Boolean, default: true },
  totalStores: { type: Number, default: 0 },
  totalRiders: { type: Number, default: 0 }
}, { timestamps: true });
RegionSchema.index({ centerLocation: '2dsphere' });

const StoreSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  regionId: { type: Schema.Types.ObjectId, ref: 'Region', required: true },
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, lowercase: true },
  category: { type: String, enum: ['food','grocery','pharmacy','courier'], required: true },
  description: String,
  imageUrl: String,
  coverUrl: String,
  phone: { type: String, required: true },
  email: String,
  address: { type: String, required: true },
  city: String,
  location: {
    type: { type: String, default: 'Point' },
    coordinates: [Number]
  },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  totalRatings: { type: Number, default: 0 },
  commissionRate: { type: Number, default: 20 },
  minOrderAmount: { type: Number, default: 0 },
  deliveryFee: { type: Number, default: 25 },
  avgPrepTime: { type: Number, default: 20 },
  workingHours: {
    opening: { type: String, default: '08:00' },
    closing: { type: String, default: '22:00' },
    days: { type: [String], default: ['mon','tue','wed','thu','fri','sat','sun'] }
  },
  isOpen: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  isApproved: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },
  totalOrders: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },
  tags: [String],
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    accountName: String
  }
}, { timestamps: true });
StoreSchema.index({ location: '2dsphere' });

const ProductSchema = new Schema({
  storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
  name: { type: String, required: true, trim: true },
  description: String,
  category: { type: String, required: true },
  imageUrl: String,
  imageEmoji: { type: String, default: '📦' },
  price: { type: Number, required: true, min: 0 },
  mrp: { type: Number, min: 0 },
  weightKg: { type: Number, required: true, default: 0.5 },
  dimensions: {
    lengthCm: { type: Number, default: 10 },
    widthCm: { type: Number, default: 10 },
    heightCm: { type: Number, default: 10 }
  },
  stockQty: { type: Number, default: 0 },
  minStockAlert: { type: Number, default: 5 },
  isAvailable: { type: Boolean, default: true },
  isVeg: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  totalSold: { type: Number, default: 0 },
  sortOrder: { type: Number, default: 0 }
}, { timestamps: true });

const RiderSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  regionId: { type: Schema.Types.ObjectId, ref: 'Region' },
  vehicleType: {
    type: String,
    enum: ['bicycle','scooty','bike','three_wheeler','four_wheeler'],
    required: true
  },
  vehicleNumber: String,
  vehicleModel: String,
  licenseNumber: String,
  licenseExpiry: Date,
  aadharNumber: String,
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    accountName: String
  },
  isOnline: { type: Boolean, default: false },
  isAvailable: { type: Boolean, default: true },
  isKycVerified: { type: Boolean, default: false },
  isSuspended: { type: Boolean, default: false },
  currentLocation: {
    type: { type: String, default: 'Point' },
    coordinates: [Number]
  },
  lastLocationAt: Date,
  score: { type: Number, default: 100, min: 0, max: 100 },
  totalDeliveries: { type: Number, default: 0 },
  totalEarnings: { type: Number, default: 0 },
  acceptanceRate: { type: Number, default: 100 },
  onTimeRate: { type: Number, default: 100 },
  avgRating: { type: Number, default: 0 },
  totalRatings: { type: Number, default: 0 },
  fraudFlags: { type: Number, default: 0 },
  totalCancellations: { type: Number, default: 0 }
}, { timestamps: true });
RiderSchema.index({ currentLocation: '2dsphere' });

const OrderItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product' },
  name: String,
  price: Number,
  qty: Number,
  weightKg: Number,
  imageEmoji: String,
  subtotal: Number
}, { _id: false });

const OrderSchema = new Schema({
  orderNumber: { type: String, unique: true, required: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
  riderId: { type: Schema.Types.ObjectId, ref: 'Rider', default: null },
  status: {
    type: String,
    enum: ['pending','accepted','preparing','ready','rider_assigned',
           'picked_up','out_for_delivery','delivered','cancelled','refunded'],
    default: 'pending'
  },
  items: [OrderItemSchema],
  subtotal: { type: Number, required: true },
  deliveryFee: { type: Number, default: 25 },
  platformFee: { type: Number, default: 5 },
  discount: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  paymentMethod: String,
  paymentStatus: {
    type: String,
    enum: ['pending','paid','failed','refunded'],
    default: 'pending'
  },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  deliveryAddress: {
    fullAddress: String,
    landmark: String,
    city: String,
    lat: Number,
    lng: Number,
    instructions: String
  },
  vehicleType: {
    type: String,
    enum: ['bicycle','scooty','bike','three_wheeler','four_wheeler']
  },
  totalWeightKg: { type: Number, default: 0 },
  totalVolumeCm3: { type: Number, default: 0 },
  estimatedDeliveryMin: Number,
  timeline: {
    placedAt: { type: Date, default: Date.now },
    acceptedAt: Date,
    preparingAt: Date,
    readyAt: Date,
    riderAssignedAt: Date,
    pickedUpAt: Date,
    outForDeliveryAt: Date,
    deliveredAt: Date,
    cancelledAt: Date
  },
  cancellationReason: String,
  cancelledBy: String,
  promoCode: String,
  promoDiscount: { type: Number, default: 0 },
  storeRating: { type: Number, min: 1, max: 5 },
  riderRating: { type: Number, min: 1, max: 5 },
  storeReview: String,
  riderReview: String,
  isRated: { type: Boolean, default: false }
}, { timestamps: true });

const PaymentSchema = new Schema({
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  method: String,
  status: {
    type: String,
    enum: ['pending','paid','failed','refunded','partially_refunded'],
    default: 'pending'
  },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  razorpaySignature: String,
  refundId: String,
  refundAmount: Number,
  refundReason: String,
  refundedAt: Date,
  isSettled: { type: Boolean, default: false },
  settledAt: Date
}, { timestamps: true });

const PromoCodeSchema = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  type: { type: String, enum: ['percentage','flat','free_delivery','cashback'], required: true },
  value: { type: Number, required: true },
  minOrderAmount: { type: Number, default: 0 },
  maxDiscount: Number,
  totalLimit: Number,
  perUserLimit: { type: Number, default: 1 },
  usedCount: { type: Number, default: 0 },
  applicableFor: { type: [String], default: ['all'] },
  expiresAt: Date,
  isActive: { type: Boolean, default: true },
  usages: [{
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
    discount: Number,
    usedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

const ReviewSchema = new Schema({
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', unique: true, required: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
  riderId: { type: Schema.Types.ObjectId, ref: 'Rider' },
  storeRating: { type: Number, min: 1, max: 5, required: true },
  riderRating: { type: Number, min: 1, max: 5 },
  storeReview: String,
  riderReview: String,
  images: [String]
}, { timestamps: true });

const NotificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['order','promo','system','rider','payment','support'] },
  data: { type: Schema.Types.Mixed },
  isRead: { type: Boolean, default: false },
  readAt: Date
}, { timestamps: true });

const SettingsSchema = new Schema({
  key: { type: String, unique: true, required: true },
  value: { type: Schema.Types.Mixed },
  type: { type: String, enum: ['string','number','boolean','object'], default: 'string' },
  category: {
    type: String,
    enum: ['delivery','payment','commission','notifications','rider','general']
  },
  description: String
}, { timestamps: true });

const RiderEarningSchema = new Schema({
  riderId: { type: Schema.Types.ObjectId, ref: 'Rider', required: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
  type: { type: String, enum: ['base','distance','incentive','tip','bonus','surge'], required: true },
  amount: { type: Number, required: true },
  description: String,
  isPaid: { type: Boolean, default: false },
  paidAt: Date
}, { timestamps: true });

const RiderScoreHistorySchema = new Schema({
  riderId: { type: Schema.Types.ObjectId, ref: 'Rider', required: true },
  event: {
    type: String,
    enum: ['on_time_delivery','late_delivery','five_star_rating','low_rating',
           'customer_complaint','fraud_detected','cancellation_after_accept',
           'perfect_week','high_acceptance_rate','gps_spoofing','no_movement','route_deviation']
  },
  points: Number,
  reason: String,
  scoreBefore: Number,
  scoreAfter: Number,
  orderId: { type: Schema.Types.ObjectId, ref: 'Order' }
}, { timestamps: true });

// ─── Register Models safely (prevent OverwriteModelError on re-run) ───────────
function getModel(name, schema) {
  return mongoose.models[name] || mongoose.model(name, schema);
}

// ─── Helper Functions ─────────────────────────────────────────────────────────

// Generate a unique order number like QD-LB8X2K-A3F1
function generateOrderNumber() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `QD-${timestamp}-${random}`;
}

// Generate referral code from first 3 chars of name
function generateReferralCode(name) {
  const prefix = name.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}${random}`;
}

// Date helpers
function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function hoursAgo(hours) {
  const d = new Date();
  d.setHours(d.getHours() - hours);
  return d;
}

function minutesAgo(minutes) {
  const d = new Date();
  d.setMinutes(d.getMinutes() - minutes);
  return d;
}

// ─── MAIN SEED FUNCTION ───────────────────────────────────────────────────────
async function seed() {
  // Connect first
  await connectDB();

  console.log('🌱 Starting database seed...\n');

  // Register all models
  const User = getModel('User', UserSchema);
  const Region = getModel('Region', RegionSchema);
  const Store = getModel('Store', StoreSchema);
  const Product = getModel('Product', ProductSchema);
  const Rider = getModel('Rider', RiderSchema);
  const Order = getModel('Order', OrderSchema);
  const Payment = getModel('Payment', PaymentSchema);
  const PromoCode = getModel('PromoCode', PromoCodeSchema);
  const Review = getModel('Review', ReviewSchema);
  const Notification = getModel('Notification', NotificationSchema);
  const Settings = getModel('Settings', SettingsSchema);
  const RiderEarning = getModel('RiderEarning', RiderEarningSchema);
  const RiderScoreHistory = getModel('RiderScoreHistory', RiderScoreHistorySchema);

  // ── STEP 1: Clear all existing collections ──────────────────────────────────
  console.log('🗑️  Clearing existing data...');
  
  const collections = [
    User, Region, Store, Product, Rider, Order,
    Payment, PromoCode, Review, Notification,
    Settings, RiderEarning, RiderScoreHistory
  ];

  // Delete all documents from each collection
  await Promise.all(collections.map(Model => Model.deleteMany({})));
  console.log('✅ All collections cleared\n');

  // ── STEP 2: Settings ────────────────────────────────────────────────────────
  console.log('⚙️  Seeding settings...');
  
  const settingsData = [
    { key: 'base_delivery_fee', value: 20, type: 'number', category: 'delivery',
      description: 'Base delivery fee in INR' },
    { key: 'per_km_rate', value: 5, type: 'number', category: 'delivery',
      description: 'Fee per km beyond base radius' },
    { key: 'platform_fee', value: 5, type: 'number', category: 'payment',
      description: 'Platform convenience fee per order' },
    { key: 'food_commission', value: 20, type: 'number', category: 'commission',
      description: 'Commission % from food stores' },
    { key: 'grocery_commission', value: 15, type: 'number', category: 'commission',
      description: 'Commission % from grocery stores' },
    { key: 'pharmacy_commission', value: 12, type: 'number', category: 'commission',
      description: 'Commission % from pharmacy stores' },
    { key: 'courier_commission', value: 18, type: 'number', category: 'commission',
      description: 'Commission % from courier stores' },
    { key: 'surge_multiplier', value: 1.5, type: 'number', category: 'delivery',
      description: 'Delivery fee multiplier during peak hours' },
    { key: 'max_delivery_radius_km', value: 10, type: 'number', category: 'delivery',
      description: 'Maximum delivery radius in km' },
    { key: 'otp_expiry_seconds', value: 60, type: 'number', category: 'general',
      description: 'OTP expiry time in seconds' },
    { key: 'max_otp_attempts', value: 3, type: 'number', category: 'general',
      description: 'Maximum OTP attempts allowed' },
    { key: 'rider_search_radius_km', value: 3, type: 'number', category: 'rider',
      description: 'Radius to search available riders' },
    { key: 'fraud_no_movement_minutes', value: 5, type: 'number', category: 'rider',
      description: 'Minutes of no movement before fraud alert' },
    { key: 'min_rider_score', value: 40, type: 'number', category: 'rider',
      description: 'Minimum score before suspension' },
    { key: 'auto_assign_timeout_seconds', value: 30, type: 'number', category: 'rider',
      description: 'Seconds before auto-assigning next rider' },
    { key: 'app_name', value: 'QuickDrop', type: 'string', category: 'general',
      description: 'Application display name' },
    { key: 'support_email', value: 'support@quickdrop.in', type: 'string', category: 'general',
      description: 'Customer support email' },
    { key: 'support_phone', value: '1800-123-4567', type: 'string', category: 'general',
      description: 'Customer support phone' },
    { key: 'push_notifications_enabled', value: true, type: 'boolean', category: 'notifications',
      description: 'Enable push notifications' },
    { key: 'sms_notifications_enabled', value: true, type: 'boolean', category: 'notifications',
      description: 'Enable SMS notifications' }
  ];

  const seededSettings = await Settings.insertMany(settingsData);
  console.log(`✅ ${seededSettings.length} settings created\n`);

  // ── STEP 3: Regions ─────────────────────────────────────────────────────────
  console.log('🗺️  Seeding regions...');
  
  const regionsData = [
    {
      name: 'Koramangala',
      city: 'Bangalore',
      state: 'Karnataka',
      zone: 'South',
      country: 'India',
      centerLocation: { type: 'Point', coordinates: [77.6197, 12.9352] },
      radiusKm: 5,
      isActive: true,
      totalStores: 2,
      totalRiders: 1
    },
    {
      name: 'HSR Layout',
      city: 'Bangalore',
      state: 'Karnataka',
      zone: 'South',
      country: 'India',
      centerLocation: { type: 'Point', coordinates: [77.6369, 12.9116] },
      radiusKm: 5,
      isActive: true,
      totalStores: 2,
      totalRiders: 1
    },
    {
      name: 'Indiranagar',
      city: 'Bangalore',
      state: 'Karnataka',
      zone: 'East',
      country: 'India',
      centerLocation: { type: 'Point', coordinates: [77.6408, 12.9784] },
      radiusKm: 4,
      isActive: true,
      totalStores: 1,
      totalRiders: 1
    },
    {
      name: 'Whitefield',
      city: 'Bangalore',
      state: 'Karnataka',
      zone: 'East',
      country: 'India',
      centerLocation: { type: 'Point', coordinates: [77.7480, 12.9698] },
      radiusKm: 6,
      isActive: true,
      totalStores: 1,
      totalRiders: 0
    }
  ];

  const seededRegions = await Region.insertMany(regionsData);
  const [koramangala, hsrLayout, indiranagar, whitefield] = seededRegions;
  console.log(`✅ ${seededRegions.length} regions created\n`);

  // ── STEP 4: Users ───────────────────────────────────────────────────────────
  console.log('👤 Seeding users...');
  
  const usersData = [
    // CUSTOMER 1 - Priya Sharma (phone: 9999999991)
    {
      name: 'Priya Sharma',
      phone: '9999999991',
      email: 'priya.sharma@demo.com',
      role: 'customer',
      isActive: true,
      isVerified: true,
      walletBalance: 250,
      lastLoginAt: hoursAgo(2),
      referralCode: generateReferralCode('Priya'),
      addresses: [
        {
          label: 'home',
          fullAddress: '12, 3rd Cross, Koramangala 4th Block, Bangalore',
          landmark: 'Near Forum Mall',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560034',
          lat: 12.9352,
          lng: 77.6197,
          isDefault: true
        },
        {
          label: 'work',
          fullAddress: '456, Outer Ring Road, Marathahalli, Bangalore',
          landmark: 'Near EPIP Zone',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560037',
          lat: 12.9591,
          lng: 77.6974,
          isDefault: false
        }
      ]
    },

    // STORE OWNER 1 - Fresh Mart (phone: 9999999992)
    {
      name: 'Sunil Menon',
      phone: '9999999992',
      email: 'sunil.menon@freshmart.com',
      role: 'store_owner',
      isActive: true,
      isVerified: true,
      walletBalance: 0,
      lastLoginAt: hoursAgo(1),
      referralCode: generateReferralCode('Sunil'),
      addresses: [
        {
          label: 'home',
          fullAddress: '78, HSR Layout, Sector 2, Bangalore',
          landmark: 'Near BDA Complex',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560102',
          lat: 12.9116,
          lng: 77.6369,
          isDefault: true
        }
      ]
    },

    // RIDER 1 - Ravi Kumar, ONLINE, SCOOTY (phone: 9999999993)
    {
      name: 'Ravi Kumar',
      phone: '9999999993',
      email: 'ravi.kumar@rider.com',
      role: 'rider',
      isActive: true,
      isVerified: true,
      walletBalance: 0,
      lastLoginAt: new Date(),
      referralCode: generateReferralCode('Ravi'),
      addresses: [
        {
          label: 'home',
          fullAddress: '34, Koramangala 1st Block, Bangalore',
          landmark: 'Near Koramangala Water Tank',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560034',
          lat: 12.9380,
          lng: 77.6220,
          isDefault: true
        }
      ]
    },

    // SUPER ADMIN (phone: 9999999994)
    {
      name: 'Super Admin',
      phone: '9999999994',
      email: 'admin@quickdrop.in',
      role: 'super_admin',
      isActive: true,
      isVerified: true,
      walletBalance: 0,
      lastLoginAt: hoursAgo(3),
      referralCode: generateReferralCode('Admin'),
      addresses: []
    },

    // NATIONAL HEAD (phone: 9999999995)
    {
      name: 'Vikram Nair',
      phone: '9999999995',
      email: 'vikram.nair@quickdrop.in',
      role: 'national_head',
      isActive: true,
      isVerified: true,
      walletBalance: 0,
      lastLoginAt: daysAgo(1),
      referralCode: generateReferralCode('Vikram'),
      addresses: []
    },

    // REGIONAL MANAGER (phone: 9999999996)
    {
      name: 'Deepa Krishnan',
      phone: '9999999996',
      email: 'deepa.krishnan@quickdrop.in',
      role: 'regional_manager',
      isActive: true,
      isVerified: true,
      walletBalance: 0,
      lastLoginAt: hoursAgo(5),
      referralCode: generateReferralCode('Deepa'),
      addresses: []
    },

    // SUPPORT AGENT (phone: 9999999997)
    {
      name: 'Arjun Pillai',
      phone: '9999999997',
      email: 'arjun.pillai@quickdrop.in',
      role: 'support_agent',
      isActive: true,
      isVerified: true,
      walletBalance: 0,
      lastLoginAt: hoursAgo(1),
      referralCode: generateReferralCode('Arjun'),
      addresses: []
    },

    // CUSTOMER 2 - Rahul Verma (phone: 9999999998)
    {
      name: 'Rahul Verma',
      phone: '9999999998',
      email: 'rahul.verma@demo.com',
      role: 'customer',
      isActive: true,
      isVerified: true,
      walletBalance: 100,
      lastLoginAt: hoursAgo(4),
      referralCode: generateReferralCode('Rahul'),
      addresses: [
        {
          label: 'home',
          fullAddress: '89, HSR Layout 27th Main, Bangalore',
          landmark: 'Near HSR BDA Club',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560102',
          lat: 12.9116,
          lng: 77.6369,
          isDefault: true
        }
      ]
    },

    // STORE OWNER 2 - Burger Palace (phone: 9999999999)
    {
      name: 'Anand Reddy',
      phone: '9999999999',
      email: 'anand.reddy@burgerpalace.com',
      role: 'store_owner',
      isActive: true,
      isVerified: true,
      walletBalance: 0,
      lastLoginAt: hoursAgo(2),
      referralCode: generateReferralCode('Anand'),
      addresses: [
        {
          label: 'work',
          fullAddress: '45, Koramangala 5th Block, Bangalore',
          landmark: 'Near Sony Signal',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560095',
          lat: 12.9310,
          lng: 77.6139,
          isDefault: true
        }
      ]
    },

    // RIDER 2 - Amit Shah, OFFLINE, BIKE (phone: 9999999000)
    {
      name: 'Amit Shah',
      phone: '9999999000',
      email: 'amit.shah@rider.com',
      role: 'rider',
      isActive: true,
      isVerified: true,
      walletBalance: 0,
      lastLoginAt: daysAgo(1),
      referralCode: generateReferralCode('Amit'),
      addresses: [
        {
          label: 'home',
          fullAddress: '56, HSR Layout 5th Sector, Bangalore',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560102',
          lat: 12.9150,
          lng: 77.6400,
          isDefault: true
        }
      ]
    },

    // RIDER 3 - Suresh Rao, ONLINE, BICYCLE (phone: 9999999001)
    {
      name: 'Suresh Rao',
      phone: '9999999001',
      email: 'suresh.rao@rider.com',
      role: 'rider',
      isActive: true,
      isVerified: true,
      walletBalance: 0,
      lastLoginAt: hoursAgo(1),
      referralCode: generateReferralCode('Suresh'),
      addresses: [
        {
          label: 'home',
          fullAddress: '23, Indiranagar 12th Main, Bangalore',
          landmark: 'Near CMH Road',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560038',
          lat: 12.9784,
          lng: 77.6408,
          isDefault: true
        }
      ]
    }
  ];

  const seededUsers = await User.insertMany(usersData);

  // Map users by phone number for easy reference
  const userMap = {};
  seededUsers.forEach(u => { userMap[u.phone] = u; });

  const customerPriya    = userMap['9999999991'];
  const ownerFreshMart   = userMap['9999999992'];
  const riderRaviUser    = userMap['9999999993'];
  const adminUser        = userMap['9999999994'];
  const regionalManager  = userMap['9999999996'];
  const customerRahul    = userMap['9999999998'];
  const ownerBurger      = userMap['9999999999'];
  const riderAmitUser    = userMap['9999999000'];
  const riderSureshUser  = userMap['9999999001'];

  // Set regional manager for Koramangala and HSR
  await Region.findByIdAndUpdate(koramangala._id, { managerId: regionalManager._id });
  await Region.findByIdAndUpdate(hsrLayout._id,   { managerId: regionalManager._id });

  console.log(`✅ ${seededUsers.length} users created\n`);

  // ── STEP 5: Stores ──────────────────────────────────────────────────────────
  console.log('🏪 Seeding stores...');
  
  const storesData = [
    // STORE 1: Burger Palace - food, Koramangala
    {
      ownerId: ownerBurger._id,
      regionId: koramangala._id,
      name: 'Burger Palace',
      slug: 'burger-palace-koramangala',
      category: 'food',
      description: 'Juicy burgers, crispy fries, and refreshing shakes. Made fresh daily!',
      phone: '9880123456',
      email: 'hello@burgerpalace.com',
      address: '45, Koramangala 5th Block, Bangalore',
      city: 'Bangalore',
      location: { type: 'Point', coordinates: [77.6139, 12.9310] },
      rating: 4.5,
      totalRatings: 234,
      commissionRate: 20,
      minOrderAmount: 99,
      deliveryFee: 30,
      avgPrepTime: 25,
      workingHours: {
        opening: '10:00',
        closing: '23:00',
        days: ['mon','tue','wed','thu','fri','sat','sun']
      },
      isOpen: true,
      isActive: true,
      isApproved: true,
      isFeatured: true,
      totalOrders: 1247,
      totalRevenue: 187050,
      tags: ['burgers','fast food','shakes','fries','quick bites'],
      bankDetails: { accountNumber: '1234567890', ifscCode: 'HDFC0001234', accountName: 'Anand Reddy' }
    },

    // STORE 2: Fresh Mart Grocery - grocery, HSR
    {
      ownerId: ownerFreshMart._id,
      regionId: hsrLayout._id,
      name: 'Fresh Mart Grocery',
      slug: 'fresh-mart-grocery-hsr',
      category: 'grocery',
      description: 'Your neighborhood grocery store. Fresh produce, dairy, bakery delivered in 15 mins!',
      phone: '9880234567',
      email: 'freshmart@demo.com',
      address: '78, HSR Layout Sector 2, Bangalore',
      city: 'Bangalore',
      location: { type: 'Point', coordinates: [77.6369, 12.9116] },
      rating: 4.3,
      totalRatings: 189,
      commissionRate: 15,
      minOrderAmount: 49,
      deliveryFee: 25,
      avgPrepTime: 15,
      workingHours: {
        opening: '07:00',
        closing: '22:00',
        days: ['mon','tue','wed','thu','fri','sat','sun']
      },
      isOpen: true,
      isActive: true,
      isApproved: true,
      isFeatured: false,
      totalOrders: 892,
      totalRevenue: 89200,
      tags: ['grocery','dairy','bakery','daily essentials','fresh'],
      bankDetails: { accountNumber: '9876543210', ifscCode: 'ICICI0001234', accountName: 'Sunil Menon' }
    },

    // STORE 3: PharmaCare - pharmacy, Indiranagar
    {
      ownerId: ownerFreshMart._id,
      regionId: indiranagar._id,
      name: 'PharmaCare',
      slug: 'pharmacare-indiranagar',
      category: 'pharmacy',
      description: 'Your trusted pharmacy. Medicines, vitamins, health products delivered safely.',
      phone: '9880345678',
      email: 'pharmacare@demo.com',
      address: '23, CMH Road, Indiranagar, Bangalore',
      city: 'Bangalore',
      location: { type: 'Point', coordinates: [77.6408, 12.9784] },
      rating: 4.7,
      totalRatings: 156,
      commissionRate: 12,
      minOrderAmount: 0,
      deliveryFee: 20,
      avgPrepTime: 10,
      workingHours: {
        opening: '08:00',
        closing: '22:00',
        days: ['mon','tue','wed','thu','fri','sat','sun']
      },
      isOpen: true,
      isActive: true,
      isApproved: true,
      isFeatured: true,
      totalOrders: 623,
      totalRevenue: 62300,
      tags: ['medicines','pharmacy','vitamins','health','hygiene'],
      bankDetails: { accountNumber: '5432167890', ifscCode: 'SBI0001234', accountName: 'Sunil Menon' }
    },

    // STORE 4: Nature's Basket - grocery, Koramangala
    {
      ownerId: ownerFreshMart._id,
      regionId: koramangala._id,
      name: "Nature's Basket",
      slug: 'natures-basket-koramangala',
      category: 'grocery',
      description: 'Premium organic fruits, vegetables, and natural products.',
      phone: '9880456789',
      email: 'naturesbasket@demo.com',
      address: '67, 80 Feet Road, Koramangala, Bangalore',
      city: 'Bangalore',
      location: { type: 'Point', coordinates: [77.6220, 12.9370] },
      rating: 4.2,
      totalRatings: 98,
      commissionRate: 15,
      minOrderAmount: 99,
      deliveryFee: 25,
      avgPrepTime: 20,
      workingHours: {
        opening: '09:00',
        closing: '21:00',
        days: ['mon','tue','wed','thu','fri','sat','sun']
      },
      isOpen: true,
      isActive: true,
      isApproved: true,
      isFeatured: false,
      totalOrders: 445,
      totalRevenue: 44500,
      tags: ['organic','fruits','vegetables','healthy','natural'],
      bankDetails: { accountNumber: '6789054321', ifscCode: 'AXIS0001234', accountName: 'Sunil Menon' }
    },

    // STORE 5: QuickBite Restaurant - food, HSR
    {
      ownerId: ownerBurger._id,
      regionId: hsrLayout._id,
      name: 'QuickBite Restaurant',
      slug: 'quickbite-restaurant-hsr',
      category: 'food',
      description: 'North Indian and South Indian cuisine. Home-style cooking with fresh ingredients.',
      phone: '9880567890',
      email: 'quickbite@demo.com',
      address: '34, 27th Main, HSR Layout, Bangalore',
      city: 'Bangalore',
      location: { type: 'Point', coordinates: [77.6350, 12.9130] },
      rating: 4.4,
      totalRatings: 312,
      commissionRate: 20,
      minOrderAmount: 149,
      deliveryFee: 35,
      avgPrepTime: 30,
      workingHours: {
        opening: '09:00',
        closing: '22:00',
        days: ['mon','tue','wed','thu','fri','sat','sun']
      },
      isOpen: false,
      isActive: true,
      isApproved: true,
      isFeatured: false,
      totalOrders: 789,
      totalRevenue: 141210,
      tags: ['thali','biryani','dal','naan','north indian'],
      bankDetails: { accountNumber: '3456789012', ifscCode: 'KOTAK0001234', accountName: 'Anand Reddy' }
    },

    // STORE 6: City Courier Hub - courier, Whitefield
    {
      ownerId: ownerBurger._id,
      regionId: whitefield._id,
      name: 'City Courier Hub',
      slug: 'city-courier-hub-whitefield',
      category: 'courier',
      description: 'Fast and reliable parcel delivery. Same-day delivery within city.',
      phone: '9880678901',
      email: 'citycourier@demo.com',
      address: '12, EPIP Zone, Whitefield, Bangalore',
      city: 'Bangalore',
      location: { type: 'Point', coordinates: [77.7480, 12.9698] },
      rating: 4.6,
      totalRatings: 78,
      commissionRate: 18,
      minOrderAmount: 49,
      deliveryFee: 50,
      avgPrepTime: 5,
      workingHours: {
        opening: '07:00',
        closing: '21:00',
        days: ['mon','tue','wed','thu','fri','sat']
      },
      isOpen: true,
      isActive: true,
      isApproved: true,
      isFeatured: false,
      totalOrders: 234,
      totalRevenue: 23400,
      tags: ['courier','parcel','delivery','same-day','package'],
      bankDetails: { accountNumber: '7890123456', ifscCode: 'YES0001234', accountName: 'Anand Reddy' }
    }
  ];

  const seededStores = await Store.insertMany(storesData);
  const [burgerPalace, freshMart, pharmaCare, naturesBasket, quickBite, cityCourier] = seededStores;

  // Add favourite stores to Priya's profile
  await User.findByIdAndUpdate(customerPriya._id, {
    $push: { savedStores: { $each: [burgerPalace._id, pharmaCare._id] } }
  });

  console.log(`✅ ${seededStores.length} stores created\n`);

  // ── STEP 6: Products ─────────────────────────────────────────────────────────
  console.log('📦 Seeding products...');
  
  const productsData = [
    // ── Burger Palace (5 products) ──
    {
      storeId: burgerPalace._id,
      name: 'Classic Burger',
      description: 'Juicy beef patty with lettuce, tomato, and our special sauce in a toasted bun.',
      category: 'burgers', imageEmoji: '🍔',
      price: 149, mrp: 179, weightKg: 0.3,
      dimensions: { lengthCm: 15, widthCm: 15, heightCm: 10 },
      stockQty: 50, minStockAlert: 5,
      isAvailable: true, isVeg: false, isFeatured: true, totalSold: 1245, sortOrder: 1
    },
    {
      storeId: burgerPalace._id,
      name: 'Cheese Pizza 8"',
      description: 'Hand-tossed pizza loaded with mozzarella cheese and signature tomato sauce.',
      category: 'pizza', imageEmoji: '🍕',
      price: 249, mrp: 299, weightKg: 0.4,
      dimensions: { lengthCm: 30, widthCm: 30, heightCm: 5 },
      stockQty: 30, minStockAlert: 5,
      isAvailable: true, isVeg: true, isFeatured: true, totalSold: 876, sortOrder: 2
    },
    {
      storeId: burgerPalace._id,
      name: 'French Fries',
      description: 'Golden crispy fries seasoned with our special spice blend. Served hot!',
      category: 'sides', imageEmoji: '🍟',
      price: 89, mrp: 99, weightKg: 0.2,
      dimensions: { lengthCm: 15, widthCm: 10, heightCm: 15 },
      stockQty: 100, minStockAlert: 10,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 2134, sortOrder: 3
    },
    {
      storeId: burgerPalace._id,
      name: 'Chocolate Shake',
      description: 'Thick and creamy chocolate milkshake made with premium ice cream.',
      category: 'drinks', imageEmoji: '🥤',
      price: 129, mrp: 149, weightKg: 0.4,
      dimensions: { lengthCm: 8, widthCm: 8, heightCm: 20 },
      stockQty: 40, minStockAlert: 5,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 567, sortOrder: 4
    },
    {
      storeId: burgerPalace._id,
      name: 'Chicken Wings',
      description: 'Crispy chicken wings tossed in tangy BBQ sauce. 6 pieces per serving.',
      category: 'starters', imageEmoji: '🍗',
      price: 199, mrp: 229, weightKg: 0.35,
      dimensions: { lengthCm: 20, widthCm: 15, heightCm: 8 },
      stockQty: 25, minStockAlert: 5,
      isAvailable: true, isVeg: false, isFeatured: false, totalSold: 445, sortOrder: 5
    },

    // ── Fresh Mart (5 products) ──
    {
      storeId: freshMart._id,
      name: 'Amul Full Cream Milk 1L',
      description: 'Fresh full cream milk from Amul. Rich in calcium and protein.',
      category: 'dairy', imageEmoji: '🥛',
      price: 68, mrp: 72, weightKg: 1.0,
      dimensions: { lengthCm: 8, widthCm: 8, heightCm: 20 },
      stockQty: 200, minStockAlert: 20,
      isAvailable: true, isVeg: true, isFeatured: true, totalSold: 3456, sortOrder: 1
    },
    {
      storeId: freshMart._id,
      name: 'Brown Bread',
      description: 'Whole wheat brown bread, freshly baked. Rich in fiber and nutrients.',
      category: 'bakery', imageEmoji: '🍞',
      price: 45, mrp: 50, weightKg: 0.4,
      dimensions: { lengthCm: 25, widthCm: 12, heightCm: 10 },
      stockQty: 3, minStockAlert: 5, // Low stock for demo alerts
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 1234, sortOrder: 2
    },
    {
      storeId: freshMart._id,
      name: 'Farm Fresh Eggs 12pc',
      description: 'Farm fresh free-range eggs. Packed hygienically for freshness.',
      category: 'dairy', imageEmoji: '🥚',
      price: 89, mrp: 99, weightKg: 0.7,
      dimensions: { lengthCm: 20, widthCm: 15, heightCm: 8 },
      stockQty: 80, minStockAlert: 10,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 876, sortOrder: 3
    },
    {
      storeId: freshMart._id,
      name: 'Amul Butter 100g',
      description: 'Creamy Amul butter. Perfect for cooking, baking, and spreading.',
      category: 'dairy', imageEmoji: '🧈',
      price: 52, mrp: 58, weightKg: 0.15,
      dimensions: { lengthCm: 10, widthCm: 5, heightCm: 5 },
      stockQty: 60, minStockAlert: 10,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 654, sortOrder: 4
    },
    {
      storeId: freshMart._id,
      name: 'Basmati Rice 1kg',
      description: 'Premium aged Basmati rice. Long grain, aromatic, fluffy when cooked.',
      category: 'grains', imageEmoji: '🌾',
      price: 120, mrp: 135, weightKg: 1.0,
      dimensions: { lengthCm: 20, widthCm: 10, heightCm: 5 },
      stockQty: 150, minStockAlert: 15,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 543, sortOrder: 5
    },

    // ── PharmaCare (5 products) ──
    {
      storeId: pharmaCare._id,
      name: 'Paracetamol 500mg',
      description: 'Effective pain relief and fever reducer. Pack of 10 tablets.',
      category: 'medicines', imageEmoji: '💊',
      price: 25, mrp: 30, weightKg: 0.05,
      dimensions: { lengthCm: 8, widthCm: 5, heightCm: 2 },
      stockQty: 500, minStockAlert: 50,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 2345, sortOrder: 1
    },
    {
      storeId: pharmaCare._id,
      name: 'Vitamin C Tablets',
      description: 'Boost your immunity with 1000mg Vitamin C. Pack of 30 tablets.',
      category: 'vitamins', imageEmoji: '🍊',
      price: 89, mrp: 99, weightKg: 0.08,
      dimensions: { lengthCm: 7, widthCm: 7, heightCm: 10 },
      stockQty: 200, minStockAlert: 20,
      isAvailable: true, isVeg: true, isFeatured: true, totalSold: 876, sortOrder: 2
    },
    {
      storeId: pharmaCare._id,
      name: 'Hand Sanitizer 200ml',
      description: '70% alcohol-based hand sanitizer. Kills 99.9% of germs. Aloe vera enriched.',
      category: 'hygiene', imageEmoji: '🧴',
      price: 79, mrp: 89, weightKg: 0.25,
      dimensions: { lengthCm: 5, widthCm: 5, heightCm: 15 },
      stockQty: 4, minStockAlert: 10, // Low stock demo
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 1234, sortOrder: 3
    },
    {
      storeId: pharmaCare._id,
      name: 'N95 Face Mask 5pc',
      description: 'High filtration N95 respirator mask. Pack of 5. Adjustable nose clip.',
      category: 'protection', imageEmoji: '😷',
      price: 149, mrp: 175, weightKg: 0.15,
      dimensions: { lengthCm: 15, widthCm: 10, heightCm: 3 },
      stockQty: 100, minStockAlert: 10,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 567, sortOrder: 4
    },
    {
      storeId: pharmaCare._id,
      name: 'Dettol Liquid 200ml',
      description: 'Original Dettol antiseptic liquid. Multi-purpose use for hygiene.',
      category: 'hygiene', imageEmoji: '🧼',
      price: 99, mrp: 115, weightKg: 0.25,
      dimensions: { lengthCm: 6, widthCm: 6, heightCm: 18 },
      stockQty: 80, minStockAlert: 10,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 789, sortOrder: 5
    },

    // ── Nature's Basket (5 products) ──
    {
      storeId: naturesBasket._id,
      name: 'Mixed Fruits 1kg',
      description: 'Seasonal mixed fruits including apples, bananas, and grapes. Fresh from farms.',
      category: 'fruits', imageEmoji: '🍎',
      price: 199, mrp: 249, weightKg: 1.1,
      dimensions: { lengthCm: 25, widthCm: 20, heightCm: 15 },
      stockQty: 30, minStockAlert: 5,
      isAvailable: true, isVeg: true, isFeatured: true, totalSold: 345, sortOrder: 1
    },
    {
      storeId: naturesBasket._id,
      name: 'Fresh Spinach 500g',
      description: 'Organically grown spinach. Rich in iron and vitamins.',
      category: 'vegetables', imageEmoji: '🥬',
      price: 35, mrp: 45, weightKg: 0.5,
      dimensions: { lengthCm: 20, widthCm: 15, heightCm: 5 },
      stockQty: 2, minStockAlert: 5, // Low stock
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 234, sortOrder: 2
    },
    {
      storeId: naturesBasket._id,
      name: 'Tomatoes 1kg',
      description: 'Vine-ripened red tomatoes. Perfect for gravies, salads, and cooking.',
      category: 'vegetables', imageEmoji: '🍅',
      price: 40, mrp: 55, weightKg: 1.1,
      dimensions: { lengthCm: 20, widthCm: 20, heightCm: 10 },
      stockQty: 50, minStockAlert: 10,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 456, sortOrder: 3
    },
    {
      storeId: naturesBasket._id,
      name: 'Paneer 200g',
      description: 'Fresh homestyle paneer made from full cream milk. Soft and creamy texture.',
      category: 'dairy', imageEmoji: '🧀',
      price: 89, mrp: 99, weightKg: 0.22,
      dimensions: { lengthCm: 12, widthCm: 8, heightCm: 4 },
      stockQty: 25, minStockAlert: 5,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 345, sortOrder: 4
    },
    {
      storeId: naturesBasket._id,
      name: 'Almond Milk 1L',
      description: 'Unsweetened almond milk. Vegan, lactose-free, rich in Vitamin E.',
      category: 'beverages', imageEmoji: '🥛',
      price: 149, mrp: 175, weightKg: 1.1,
      dimensions: { lengthCm: 8, widthCm: 6, heightCm: 25 },
      stockQty: 20, minStockAlert: 5,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 123, sortOrder: 5
    },

    // ── QuickBite (5 products) ──
    {
      storeId: quickBite._id,
      name: 'Veg Thali',
      description: 'Complete meal with dal, sabzi, rice, roti, salad and pickle.',
      category: 'thali', imageEmoji: '🍛',
      price: 179, mrp: 199, weightKg: 0.5,
      dimensions: { lengthCm: 30, widthCm: 30, heightCm: 8 },
      stockQty: 30, minStockAlert: 5,
      isAvailable: true, isVeg: true, isFeatured: true, totalSold: 678, sortOrder: 1
    },
    {
      storeId: quickBite._id,
      name: 'Dal Tadka',
      description: 'Yellow dal tempered with ghee, cumin, and spices.',
      category: 'dal', imageEmoji: '🥣',
      price: 129, mrp: 149, weightKg: 0.35,
      dimensions: { lengthCm: 15, widthCm: 15, heightCm: 8 },
      stockQty: 40, minStockAlert: 5,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 456, sortOrder: 2
    },
    {
      storeId: quickBite._id,
      name: 'Butter Naan 4pc',
      description: 'Soft and fluffy butter naan baked fresh in tandoor. 4 pieces.',
      category: 'breads', imageEmoji: '🫓',
      price: 79, mrp: 89, weightKg: 0.2,
      dimensions: { lengthCm: 25, widthCm: 20, heightCm: 3 },
      stockQty: 60, minStockAlert: 10,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 789, sortOrder: 3
    },
    {
      storeId: quickBite._id,
      name: 'Veg Biryani',
      description: 'Aromatic basmati rice cooked with seasonal vegetables and whole spices.',
      category: 'rice', imageEmoji: '🍚',
      price: 229, mrp: 269, weightKg: 0.6,
      dimensions: { lengthCm: 20, widthCm: 20, heightCm: 12 },
      stockQty: 20, minStockAlert: 5,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 345, sortOrder: 4
    },
    {
      storeId: quickBite._id,
      name: 'Sweet Lassi 500ml',
      description: 'Chilled sweet lassi made with fresh yogurt. Topped with malai.',
      category: 'drinks', imageEmoji: '🥛',
      price: 89, mrp: 99, weightKg: 0.55,
      dimensions: { lengthCm: 8, widthCm: 8, heightCm: 20 },
      stockQty: 50, minStockAlert: 5,
      isAvailable: true, isVeg: true, isFeatured: false, totalSold: 234, sortOrder: 5
    }
  ];

  const seededProducts = await Product.insertMany(productsData);
  console.log(`✅ ${seededProducts.length} products created\n`);

  // Build product lookup maps by store
  const productsByStore = {};
  seededProducts.forEach(p => {
    const key = p.storeId.toString();
    if (!productsByStore[key]) productsByStore[key] = [];
    productsByStore[key].push(p);
  });

  // Shorthand references
  const bp = productsByStore[burgerPalace._id.toString()];  // Burger Palace products
  const fm = productsByStore[freshMart._id.toString()];     // Fresh Mart products
  const pc = productsByStore[pharmaCare._id.toString()];    // PharmaCare products
  const nb = productsByStore[naturesBasket._id.toString()]; // Nature's Basket products
  const qb = productsByStore[quickBite._id.toString()];     // QuickBite products

  // ── STEP 7: Riders ──────────────────────────────────────────────────────────
  console.log('🏍️  Seeding riders...');
  
  const ridersData = [
    // Rider 1: Ravi Kumar - ONLINE, SCOOTY, HIGH SCORE 92
    {
      userId: riderRaviUser._id,
      regionId: koramangala._id,
      vehicleType: 'scooty',
      vehicleNumber: 'KA01AB1234',
      vehicleModel: 'Honda Activa 6G',
      licenseNumber: 'KA0120190012345',
      licenseExpiry: new Date('2028-06-30'),
      aadharNumber: '123456789012',
      bankDetails: { accountNumber: '1234567890', ifscCode: 'HDFC0001234', accountName: 'Ravi Kumar' },
      isOnline: true,
      isAvailable: true,
      isKycVerified: true,
      isSuspended: false,
      currentLocation: { type: 'Point', coordinates: [77.6197, 12.9352] },
      lastLocationAt: new Date(),
      score: 92,
      totalDeliveries: 1247,
      totalEarnings: 87290,
      acceptanceRate: 94,
      onTimeRate: 91,
      avgRating: 4.7,
      totalRatings: 456,
      fraudFlags: 0,
      totalCancellations: 12
    },

    // Rider 2: Amit Shah - OFFLINE, BIKE, MEDIUM SCORE 78
    {
      userId: riderAmitUser._id,
      regionId: hsrLayout._id,
      vehicleType: 'bike',
      vehicleNumber: 'KA02CD5678',
      vehicleModel: 'Bajaj Pulsar 150',
      licenseNumber: 'KA0220200045678',
      licenseExpiry: new Date('2027-09-15'),
      aadharNumber: '234567890123',
      bankDetails: { accountNumber: '2345678901', ifscCode: 'ICICI0001234', accountName: 'Amit Shah' },
      isOnline: false,
      isAvailable: false,
      isKycVerified: true,
      isSuspended: false,
      currentLocation: { type: 'Point', coordinates: [77.6369, 12.9116] },
      lastLocationAt: daysAgo(1),
      score: 78,
      totalDeliveries: 634,
      totalEarnings: 44380,
      acceptanceRate: 82,
      onTimeRate: 79,
      avgRating: 4.3,
      totalRatings: 234,
      fraudFlags: 1,
      totalCancellations: 34
    },

    // Rider 3: Suresh Rao - ONLINE, BICYCLE, WARNING SCORE 65
    {
      userId: riderSureshUser._id,
      regionId: indiranagar._id,
      vehicleType: 'bicycle',
      vehicleNumber: null,
      vehicleModel: 'Hero Sprint Pro',
      licenseNumber: null,
      aadharNumber: '345678901234',
      bankDetails: { accountNumber: '3456789012', ifscCode: 'SBI0001234', accountName: 'Suresh Rao' },
      isOnline: true,
      isAvailable: true,
      isKycVerified: false, // KYC pending
      isSuspended: false,
      currentLocation: { type: 'Point', coordinates: [77.6408, 12.9784] },
      lastLocationAt: minutesAgo(5),
      score: 65,
      totalDeliveries: 189,
      totalEarnings: 13230,
      acceptanceRate: 71,
      onTimeRate: 68,
      avgRating: 3.9,
      totalRatings: 89,
      fraudFlags: 0,
      totalCancellations: 23
    }
  ];

  const seededRiders = await Rider.insertMany(ridersData);
  const [raviRider, amitRider, sureshRider] = seededRiders;
  console.log(`✅ ${seededRiders.length} riders created\n`);

  // ── STEP 8: Orders ──────────────────────────────────────────────────────────
  console.log('📋 Seeding orders...');

  // Delivery addresses
  const priyaAddr = {
    fullAddress: '12, 3rd Cross, Koramangala 4th Block, Bangalore',
    landmark: 'Near Forum Mall',
    city: 'Bangalore',
    lat: 12.9352,
    lng: 77.6197,
    instructions: 'Please ring the bell twice'
  };

  const rahulAddr = {
    fullAddress: '89, HSR Layout 27th Main, Bangalore',
    landmark: 'Near HSR BDA Club',
    city: 'Bangalore',
    lat: 12.9116,
    lng: 77.6369,
    instructions: 'Leave at security gate if not home'
  };

  const ordersData = [
    // ── ORDER 1: DELIVERED + RATED (Priya → Burger Palace) ──
    {
      orderNumber: generateOrderNumber(),
      customerId: customerPriya._id,
      storeId: burgerPalace._id,
      riderId: raviRider._id,
      status: 'delivered',
      items: [
        { productId: bp[0]._id, name: 'Classic Burger', price: 149, qty: 2, weightKg: 0.3, imageEmoji: '🍔', subtotal: 298 },
        { productId: bp[2]._id, name: 'French Fries',   price: 89,  qty: 1, weightKg: 0.2, imageEmoji: '🍟', subtotal: 89  }
      ],
      subtotal: 387, deliveryFee: 30, platformFee: 5, discount: 0, totalAmount: 422,
      paymentMethod: 'razorpay', paymentStatus: 'paid',
      razorpayOrderId: 'order_demo001', razorpayPaymentId: 'pay_demo001',
      deliveryAddress: priyaAddr,
      vehicleType: 'scooty', totalWeightKg: 0.8, totalVolumeCm3: 5625, estimatedDeliveryMin: 35,
      timeline: {
        placedAt: daysAgo(2),
        acceptedAt:      new Date(daysAgo(2).getTime() + 2*60000),
        preparingAt:     new Date(daysAgo(2).getTime() + 3*60000),
        readyAt:         new Date(daysAgo(2).getTime() + 28*60000),
        riderAssignedAt: new Date(daysAgo(2).getTime() + 5*60000),
        pickedUpAt:      new Date(daysAgo(2).getTime() + 30*60000),
        outForDeliveryAt:new Date(daysAgo(2).getTime() + 31*60000),
        deliveredAt:     new Date(daysAgo(2).getTime() + 48*60000)
      },
      storeRating: 5, riderRating: 5,
      storeReview: 'Amazing burgers! Super fresh and hot. Will order again!',
      riderReview: 'Ravi was super fast and friendly!',
      isRated: true, createdAt: daysAgo(2)
    },

    // ── ORDER 2: DELIVERED + RATED (Rahul → Fresh Mart) ──
    {
      orderNumber: generateOrderNumber(),
      customerId: customerRahul._id,
      storeId: freshMart._id,
      riderId: raviRider._id,
      status: 'delivered',
      items: [
        { productId: fm[0]._id, name: 'Amul Full Cream Milk 1L', price: 68,  qty: 2, weightKg: 1.0,  imageEmoji: '🥛', subtotal: 136 },
        { productId: fm[4]._id, name: 'Basmati Rice 1kg',         price: 120, qty: 1, weightKg: 1.0,  imageEmoji: '🌾', subtotal: 120 },
        { productId: fm[3]._id, name: 'Amul Butter 100g',         price: 52,  qty: 1, weightKg: 0.15, imageEmoji: '🧈', subtotal: 52  }
      ],
      subtotal: 308, deliveryFee: 25, platformFee: 5, discount: 50, totalAmount: 288,
      paymentMethod: 'razorpay', paymentStatus: 'paid',
      razorpayOrderId: 'order_demo002', razorpayPaymentId: 'pay_demo002',
      deliveryAddress: rahulAddr,
      vehicleType: 'scooty', totalWeightKg: 3.15, totalVolumeCm3: 12000, estimatedDeliveryMin: 25,
      promoCode: 'FIRST50', promoDiscount: 50,
      timeline: {
        placedAt: daysAgo(5),
        acceptedAt:      new Date(daysAgo(5).getTime() + 1*60000),
        preparingAt:     new Date(daysAgo(5).getTime() + 2*60000),
        readyAt:         new Date(daysAgo(5).getTime() + 17*60000),
        riderAssignedAt: new Date(daysAgo(5).getTime() + 3*60000),
        pickedUpAt:      new Date(daysAgo(5).getTime() + 18*60000),
        outForDeliveryAt:new Date(daysAgo(5).getTime() + 19*60000),
        deliveredAt:     new Date(daysAgo(5).getTime() + 32*60000)
      },
      storeRating: 4, riderRating: 4,
      storeReview: 'Good quality products, well packed.',
      riderReview: 'Delivered on time, professional.',
      isRated: true, createdAt: daysAgo(5)
    },

    // ── ORDER 3: OUT FOR DELIVERY (Priya → PharmaCare) ──
    {
      orderNumber: generateOrderNumber(),
      customerId: customerPriya._id,
      storeId: pharmaCare._id,
      riderId: raviRider._id,
      status: 'out_for_delivery',
      items: [
        { productId: pc[0]._id, name: 'Paracetamol 500mg', price: 25, qty: 2, weightKg: 0.05, imageEmoji: '💊', subtotal: 50 },
        { productId: pc[1]._id, name: 'Vitamin C Tablets',  price: 89, qty: 1, weightKg: 0.08, imageEmoji: '🍊', subtotal: 89 }
      ],
      subtotal: 139, deliveryFee: 20, platformFee: 5, discount: 0, totalAmount: 164,
      paymentMethod: 'razorpay', paymentStatus: 'paid',
      deliveryAddress: priyaAddr,
      vehicleType: 'bicycle', totalWeightKg: 0.18, totalVolumeCm3: 1350, estimatedDeliveryMin: 18,
      timeline: {
        placedAt:        hoursAgo(1),
        acceptedAt:      hoursAgo(1),
        preparingAt:     minutesAgo(55),
        readyAt:         minutesAgo(20),
        riderAssignedAt: minutesAgo(50),
        pickedUpAt:      minutesAgo(18),
        outForDeliveryAt:minutesAgo(15)
      },
      createdAt: hoursAgo(1)
    },

    // ── ORDER 4: OUT FOR DELIVERY (Rahul → Burger Palace) ──
    {
      orderNumber: generateOrderNumber(),
      customerId: customerRahul._id,
      storeId: burgerPalace._id,
      riderId: sureshRider._id,
      status: 'out_for_delivery',
      items: [
        { productId: bp[1]._id, name: 'Cheese Pizza 8"',   price: 249, qty: 1, weightKg: 0.4, imageEmoji: '🍕', subtotal: 249 },
        { productId: bp[3]._id, name: 'Chocolate Shake',   price: 129, qty: 2, weightKg: 0.4, imageEmoji: '🥤', subtotal: 258 }
      ],
      subtotal: 507, deliveryFee: 30, platformFee: 5, discount: 30, totalAmount: 512,
      paymentMethod: 'wallet', paymentStatus: 'paid',
      deliveryAddress: rahulAddr,
      vehicleType: 'scooty', totalWeightKg: 1.2, totalVolumeCm3: 9750, estimatedDeliveryMin: 40,
      promoCode: 'SAVE30', promoDiscount: 30,
      timeline: {
        placedAt:        hoursAgo(2),
        acceptedAt:      minutesAgo(118),
        preparingAt:     minutesAgo(115),
        readyAt:         minutesAgo(90),
        riderAssignedAt: minutesAgo(110),
        pickedUpAt:      minutesAgo(88),
        outForDeliveryAt:minutesAgo(85)
      },
      createdAt: hoursAgo(2)
    },

    // ── ORDER 5: PREPARING (Priya → Fresh Mart) ──
    {
      orderNumber: generateOrderNumber(),
      customerId: customerPriya._id,
      storeId: freshMart._id,
      riderId: null,
      status: 'preparing',
      items: [
        { productId: fm[2]._id, name: 'Farm Fresh Eggs 12pc', price: 89, qty: 1, weightKg: 0.7, imageEmoji: '🥚', subtotal: 89 },
        { productId: fm[1]._id, name: 'Brown Bread',           price: 45, qty: 2, weightKg: 0.4, imageEmoji: '🍞', subtotal: 90 }
      ],
      subtotal: 179, deliveryFee: 25, platformFee: 5, discount: 0, totalAmount: 209,
      paymentMethod: 'cod', paymentStatus: 'pending',
      deliveryAddress: priyaAddr,
      vehicleType: 'bicycle', totalWeightKg: 1.5, totalVolumeCm3: 8750, estimatedDeliveryMin: 20,
      timeline: {
        placedAt:    minutesAgo(25),
        acceptedAt:  minutesAgo(23),
        preparingAt: minutesAgo(20)
      },
      createdAt: minutesAgo(25)
    },

    // ── ORDER 6: PREPARING (Rahul → QuickBite) ──
    {
      orderNumber: generateOrderNumber(),
      customerId: customerRahul._id,
      storeId: quickBite._id,
      riderId: null,
      status: 'preparing',
      items: [
        { productId: qb[0]._id, name: 'Veg Thali',       price: 179, qty: 2, weightKg: 0.5,  imageEmoji: '🍛', subtotal: 358 },
        { productId: qb[4]._id, name: 'Sweet Lassi 500ml',price: 89,  qty: 2, weightKg: 0.55, imageEmoji: '🥛', subtotal: 178 }
      ],
      subtotal: 536, deliveryFee: 35, platformFee: 5, discount: 0, totalAmount: 576,
      paymentMethod: 'razorpay', paymentStatus: 'paid',
      deliveryAddress: rahulAddr,
      vehicleType: 'scooty', totalWeightKg: 2.1, totalVolumeCm3: 16500, estimatedDeliveryMin: 45,
      timeline: {
        placedAt:    minutesAgo(15),
        acceptedAt:  minutesAgo(12),
        preparingAt: minutesAgo(10)
      },
      createdAt: minutesAgo(15)
    },

    // ── ORDER 7: PENDING (Priya → Nature's Basket) ──
    {
      orderNumber: generateOrderNumber(),
      customerId: customerPriya._id,
      storeId: naturesBasket._id,
      riderId: null,
      status: 'pending',
      items: [
        { productId: nb[0]._id, name: 'Mixed Fruits 1kg', price: 199, qty: 1, weightKg: 1.1,  imageEmoji: '🍎', subtotal: 199 },
        { productId: nb[3]._id, name: 'Paneer 200g',       price: 89,  qty: 1, weightKg: 0.22, imageEmoji: '🧀', subtotal: 89  }
      ],
      subtotal: 288, deliveryFee: 25, platformFee: 5, discount: 0, totalAmount: 318,
      paymentMethod: 'razorpay', paymentStatus: 'paid',
      deliveryAddress: priyaAddr,
      vehicleType: 'bicycle', totalWeightKg: 1.32, totalVolumeCm3: 9000, estimatedDeliveryMin: 30,
      timeline: { placedAt: minutesAgo(3) },
      createdAt: minutesAgo(3)
    },

    // ── ORDER 8: ACCEPTED (Rahul → PharmaCare) ──
    {
      orderNumber: generateOrderNumber(),
      customerId: customerRahul._id,
      storeId: pharmaCare._id,
      riderId: null,
      status: 'accepted',
      items: [
        { productId: pc[2]._id, name: 'Hand Sanitizer 200ml', price: 79, qty: 2, weightKg: 0.25, imageEmoji: '🧴', subtotal: 158 },
        { productId: pc[4]._id, name: 'Dettol Liquid 200ml',  price: 99, qty: 1, weightKg: 0.25, imageEmoji: '🧼', subtotal: 99  }
      ],
      subtotal: 257, deliveryFee: 20, platformFee: 5, discount: 0, totalAmount: 282,
      paymentMethod: 'wallet', paymentStatus: 'paid',
      deliveryAddress: rahulAddr,
      vehicleType: 'bicycle', totalWeightKg: 0.75, totalVolumeCm3: 4050, estimatedDeliveryMin: 20,
      timeline: {
        placedAt:   minutesAgo(8),
        acceptedAt: minutesAgo(6)
      },
      createdAt: minutesAgo(8)
    },

    // ── ORDER 9: CANCELLED (Priya → Burger Palace) ──
    {
      orderNumber: generateOrderNumber(),
      customerId: customerPriya._id,
      storeId: burgerPalace._id,
      riderId: null,
      status: 'cancelled',
      items: [
        { productId: bp[4]._id, name: 'Chicken Wings', price: 199, qty: 1, weightKg: 0.35, imageEmoji: '🍗', subtotal: 199 }
      ],
      subtotal: 199, deliveryFee: 30, platformFee: 5, discount: 0, totalAmount: 234,
      paymentMethod: 'razorpay', paymentStatus: 'refunded',
      deliveryAddress: priyaAddr,
      vehicleType: 'scooty', totalWeightKg: 0.35, totalVolumeCm3: 2400, estimatedDeliveryMin: 35,
      cancellationReason: 'Changed my mind',
      cancelledBy: 'customer',
      timeline: {
        placedAt:    daysAgo(1),
        cancelledAt: new Date(daysAgo(1).getTime() + 5*60000)
      },
      createdAt: daysAgo(1)
    },

    // ── ORDER 10: READY (Rahul → Fresh Mart) ──
    {
      orderNumber: generateOrderNumber(),
      customerId: customerRahul._id,
      storeId: freshMart._id,
      riderId: null,
      status: 'ready',
      items: [
        { productId: fm[0]._id, name: 'Amul Full Cream Milk 1L', price: 68, qty: 3, weightKg: 1.0,  imageEmoji: '🥛', subtotal: 204 },
        { productId: fm[3]._id, name: 'Amul Butter 100g',         price: 52, qty: 2, weightKg: 0.15, imageEmoji: '🧈', subtotal: 104 }
      ],
      subtotal: 308, deliveryFee: 25, platformFee: 5, discount: 0, totalAmount: 338,
      paymentMethod: 'cod', paymentStatus: 'pending',
      deliveryAddress: rahulAddr,
      vehicleType: 'scooty', totalWeightKg: 3.3, totalVolumeCm3: 11500, estimatedDeliveryMin: 25,
      timeline: {
        placedAt:    minutesAgo(35),
        acceptedAt:  minutesAgo(33),
        preparingAt: minutesAgo(30),
        readyAt:     minutesAgo(10)
      },
      createdAt: minutesAgo(35)
    }
  ];

  const seededOrders = await Order.insertMany(ordersData);
  console.log(`✅ ${seededOrders.length} orders created\n`);

  // ── STEP 9: Payments ─────────────────────────────────────────────────────────
  console.log('💳 Seeding payments...');
  
  const paymentsData = [];
  seededOrders.forEach((order, idx) => {
    // Only create payment records for paid/refunded orders
    if (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') {
      paymentsData.push({
        orderId: order._id,
        customerId: order.customerId,
        amount: order.totalAmount,
        currency: 'INR',
        method: order.paymentMethod,
        status: order.paymentStatus === 'refunded' ? 'refunded' : 'paid',
        razorpayOrderId:   order.razorpayOrderId   || null,
        razorpayPaymentId: order.razorpayPaymentId || null,
        razorpaySignature: order.razorpayPaymentId ? `sig_demo_${idx + 1}` : null,
        refundId:      order.paymentStatus === 'refunded' ? `rfnd_demo${idx + 1}` : null,
        refundAmount:  order.paymentStatus === 'refunded' ? order.totalAmount : null,
        refundReason:  order.paymentStatus === 'refunded' ? 'Customer cancelled order' : null,
        refundedAt:    order.paymentStatus === 'refunded' ? order.timeline?.cancelledAt : null,
        isSettled:  order.status === 'delivered',
        settledAt:  order.status === 'delivered' ? new Date() : null
      });
    }
  });

  const seededPayments = await Payment.insertMany(paymentsData);
  console.log(`✅ ${seededPayments.length} payments created\n`);

  // ── STEP 10: Reviews ─────────────────────────────────────────────────────────
  console.log('⭐ Seeding reviews...');
  
  const deliveredOrders = seededOrders.filter(o => o.status === 'delivered');
  const reviewsData = deliveredOrders.map(order => ({
    orderId:     order._id,
    customerId:  order.customerId,
    storeId:     order.storeId,
    riderId:     order.riderId,
    storeRating: order.storeRating,
    riderRating: order.riderRating,
    storeReview: order.storeReview,
    riderReview: order.riderReview,
    images: []
  }));

  const seededReviews = await Review.insertMany(reviewsData);
  console.log(`✅ ${seededReviews.length} reviews created\n`);

  // ── STEP 11: Promo Codes ─────────────────────────────────────────────────────
  console.log('🎟️  Seeding promo codes...');
  
  const promoCodesData = [
    {
      code: 'FIRST50',
      type: 'percentage',
      value: 50,
      minOrderAmount: 99,
      maxDiscount: 100,
      totalLimit: 1000,
      perUserLimit: 1,
      usedCount: 1,
      applicableFor: ['all'],
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      isActive: true,
      usages: [{ userId: customerRahul._id, orderId: seededOrders[1]._id, discount: 50, usedAt: daysAgo(5) }]
    },
    {
      code: 'FREEDEL',
      type: 'free_delivery',
      value: 100,
      minOrderAmount: 199,
      maxDiscount: 50,
      totalLimit: 500,
      perUserLimit: 3,
      usedCount: 0,
      applicableFor: ['food','grocery'],
      expiresAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      isActive: true,
      usages: []
    },
    {
      code: 'SAVE30',
      type: 'flat',
      value: 30,
      minOrderAmount: 149,
      maxDiscount: 30,
      totalLimit: 2000,
      perUserLimit: 5,
      usedCount: 1,
      applicableFor: ['all'],
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      isActive: true,
      usages: [{ userId: customerRahul._id, orderId: seededOrders[3]._id, discount: 30, usedAt: hoursAgo(2) }]
    },
    {
      code: 'CASHBACK10',
      type: 'cashback',
      value: 10,
      minOrderAmount: 249,
      maxDiscount: 50,
      totalLimit: 100,
      perUserLimit: 2,
      usedCount: 0,
      applicableFor: ['pharmacy'],
      expiresAt: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      isActive: true,
      usages: []
    }
  ];

  const seededPromoCodes = await PromoCode.insertMany(promoCodesData);
  console.log(`✅ ${seededPromoCodes.length} promo codes created\n`);

  // ── STEP 12: Rider Earnings ──────────────────────────────────────────────────
  console.log('💰 Seeding rider earnings...');
  
  const riderEarningsData = [
    // Ravi Kumar earnings
    { riderId: raviRider._id, orderId: seededOrders[0]._id, type: 'base',      amount: 45, description: 'Base delivery fee', isPaid: true,  paidAt: daysAgo(1), createdAt: daysAgo(2) },
    { riderId: raviRider._id, orderId: seededOrders[0]._id, type: 'distance',  amount: 15, description: 'Distance bonus (3km)', isPaid: true, paidAt: daysAgo(1), createdAt: daysAgo(2) },
    { riderId: raviRider._id, orderId: seededOrders[1]._id, type: 'base',      amount: 45, description: 'Base delivery fee', isPaid: true,  paidAt: daysAgo(1), createdAt: daysAgo(5) },
    { riderId: raviRider._id, orderId: seededOrders[1]._id, type: 'distance',  amount: 10, description: 'Distance bonus (2km)', isPaid: true, paidAt: daysAgo(1), createdAt: daysAgo(5) },
    { riderId: raviRider._id, orderId: null,                type: 'incentive', amount: 100, description: '10 deliveries in a day bonus', isPaid: false, createdAt: daysAgo(1) },
    { riderId: raviRider._id, orderId: null,                type: 'bonus',     amount: 50, description: 'Weekend peak bonus', isPaid: false, createdAt: daysAgo(1) },
    { riderId: raviRider._id, orderId: seededOrders[2]._id, type: 'base',      amount: 40, description: 'Base delivery fee', isPaid: false, createdAt: hoursAgo(1) },
    // Amit Shah earnings
    { riderId: amitRider._id, orderId: null, type: 'base',      amount: 35, description: 'Base delivery fee', isPaid: true, paidAt: daysAgo(1), createdAt: daysAgo(2) },
    { riderId: amitRider._id, orderId: null, type: 'distance',  amount: 20, description: 'Distance bonus', isPaid: true, paidAt: daysAgo(1), createdAt: daysAgo(2) },
    { riderId: amitRider._id, orderId: null, type: 'incentive', amount: 30, description: 'Evening surge bonus', isPaid: true, paidAt: daysAgo(1), createdAt: daysAgo(2) },
    // Suresh Rao earnings
    { riderId: sureshRider._id, orderId: seededOrders[3]._id, type: 'base',     amount: 35, description: 'Base delivery fee', isPaid: false, createdAt: hoursAgo(2) },
    { riderId: sureshRider._id, orderId: seededOrders[3]._id, type: 'distance', amount: 8,  description: 'Distance bonus (1.6km)', isPaid: false, createdAt: hoursAgo(2) }
  ];

  const seededRiderEarnings = await RiderEarning.insertMany(riderEarningsData);
  console.log(`✅ ${seededRiderEarnings.length} rider earnings created\n`);

  // ── STEP 13: Rider Score History ─────────────────────────────────────────────
  console.log('📊 Seeding rider score history...');
  
  const scoreHistoryData = [
    // Ravi's history (score 92)
    { riderId: raviRider._id,  event: 'on_time_delivery',      points: 5,  reason: 'Delivered within estimated time', scoreBefore: 87, scoreAfter: 92, orderId: seededOrders[0]._id, createdAt: daysAgo(2) },
    { riderId: raviRider._id,  event: 'five_star_rating',      points: 3,  reason: 'Customer gave 5 star rating',     scoreBefore: 84, scoreAfter: 87, orderId: seededOrders[0]._id, createdAt: daysAgo(3) },
    { riderId: raviRider._id,  event: 'perfect_week',          points: 10, reason: 'All deliveries on time for a week', scoreBefore: 74, scoreAfter: 84, orderId: null, createdAt: daysAgo(8) },
    // Amit's history (score 78)
    { riderId: amitRider._id,  event: 'late_delivery',         points: -5, reason: 'Delivery was 15 minutes late',      scoreBefore: 83, scoreAfter: 78, orderId: null, createdAt: daysAgo(3) },
    { riderId: amitRider._id,  event: 'cancellation_after_accept', points: -8, reason: 'Cancelled order after accepting', scoreBefore: 91, scoreAfter: 83, orderId: null, createdAt: daysAgo(7) },
    // Suresh's history (score 65)
    { riderId: sureshRider._id, event: 'low_rating',           points: -10, reason: 'Customer gave 2 star rating',     scoreBefore: 75, scoreAfter: 65, orderId: null, createdAt: daysAgo(4) },
    { riderId: sureshRider._id, event: 'no_movement',          points: -5,  reason: 'No GPS movement for 6 minutes',   scoreBefore: 80, scoreAfter: 75, orderId: null, createdAt: daysAgo(6) }
  ];

  const seededScoreHistory = await RiderScoreHistory.insertMany(scoreHistoryData);
  console.log(`✅ ${seededScoreHistory.length} score history records created\n`);

  // ── STEP 14: Notifications ───────────────────────────────────────────────────
  console.log('🔔 Seeding notifications...');
  
  const notificationsData = [
    // Priya's notifications
    { userId: customerPriya._id, title: 'Order Delivered! 🎉', message: 'Your order from Burger Palace has been delivered. Rate your experience!', type: 'order', data: { orderId: seededOrders[0]._id }, isRead: true, readAt: daysAgo(2), createdAt: daysAgo(2) },
    { userId: customerPriya._id, title: 'Order Out for Delivery! 🏍️', message: 'Your medicines are on the way. Ravi Kumar will deliver in ~15 mins.', type: 'order', data: { orderId: seededOrders[2]._id }, isRead: false, createdAt: minutesAgo(15) },
    { userId: customerPriya._id, title: '💰 Special Offer!', message: 'Use code SAVE30 and get ₹30 off your next order. Valid till Sunday!', type: 'promo', data: { promoCode: 'SAVE30' }, isRead: false, createdAt: hoursAgo(6) },
    { userId: customerPriya._id, title: 'Order Placed ✅', message: "Your order from Nature's Basket is being confirmed.", type: 'order', data: { orderId: seededOrders[6]._id }, isRead: false, createdAt: minutesAgo(3) },
    // Rahul's notifications
    { userId: customerRahul._id, title: 'Welcome Bonus! 🎁', message: '₹100 has been added to your wallet. Use it on your next order!', type: 'payment', data: { amount: 100 }, isRead: true, readAt: daysAgo(10), createdAt: daysAgo(10) },
    { userId: customerRahul._id, title: 'Preparing Your Order 👨‍🍳', message: 'QuickBite is preparing your order. Estimated pickup in 20 mins.', type: 'order', data: { orderId: seededOrders[5]._id }, isRead: false, createdAt: minutesAgo(10) },
    { userId: customerRahul._id, title: 'Free Delivery! 🚀', message: 'Use FREEDEL for free delivery on orders above ₹199. Limited time!', type: 'promo', data: { promoCode: 'FREEDEL' }, isRead: false, createdAt: hoursAgo(12) },
    // Ravi's notifications (rider)
    { userId: riderRaviUser._id, title: 'New Order Request! 📦', message: 'Order from PharmaCare, 2.1 km away. Earnings: ₹55', type: 'rider', data: { orderId: seededOrders[2]._id }, isRead: true, readAt: hoursAgo(1), createdAt: hoursAgo(1) },
    { userId: riderRaviUser._id, title: 'Score Updated! 🏆', message: 'Your performance score increased to 92. Keep it up!', type: 'system', data: { score: 92 }, isRead: false, createdAt: daysAgo(2) },
    // Admin notifications
    { userId: adminUser._id, title: 'New Store Registered 🏪', message: 'City Courier Hub has registered and needs approval.', type: 'system', data: { storeId: cityCourier._id }, isRead: true, readAt: daysAgo(1), createdAt: daysAgo(2) }
  ];

  const seededNotifications = await Notification.insertMany(notificationsData);
  console.log(`✅ ${seededNotifications.length} notifications created\n`);

  // ── FINAL SUMMARY ────────────────────────────────────────────────────────────
  console.log('\n════════════════════════════════════════════════════');
  console.log('✅  DATABASE SEED COMPLETED SUCCESSFULLY!');
  console.log('════════════════════════════════════════════════════\n');

  console.log('📊 TOTALS:');
  console.log(`   ⚙️  Settings:          ${seededSettings.length}`);
  console.log(`   🗺️  Regions:           ${seededRegions.length}`);
  console.log(`   👤 Users:             ${seededUsers.length}`);
  console.log(`   🏪 Stores:            ${seededStores.length}`);
  console.log(`   📦 Products:          ${seededProducts.length}`);
  console.log(`   🏍️  Riders:            ${seededRiders.length}`);
  console.log(`   📋 Orders:            ${seededOrders.length}`);
  console.log(`   💳 Payments:          ${seededPayments.length}`);
  console.log(`   ⭐ Reviews:           ${seededReviews.length}`);
  console.log(`   🎟️  Promo Codes:       ${seededPromoCodes.length}`);
  console.log(`   💰 Rider Earnings:    ${seededRiderEarnings.length}`);
  console.log(`   📊 Score History:     ${seededScoreHistory.length}`);
  console.log(`   🔔 Notifications:     ${seededNotifications.length}`);

  console.log('\n🔐 DEMO LOGIN (OTP: 123456 for ALL accounts):');
  console.log('   Customer 1:        9999999991  (Priya Sharma)');
  console.log('   Customer 2:        9999999998  (Rahul Verma)');
  console.log('   Store Owner 1:     9999999992  (Fresh Mart - Sunil)');
  console.log('   Store Owner 2:     9999999999  (Burger Palace - Anand)');
  console.log('   Rider (online):    9999999993  (Ravi Kumar - Scooty 🛵)');
  console.log('   Rider (offline):   9999999000  (Amit Shah - Bike 🏍️)');
  console.log('   Rider (online):    9999999001  (Suresh Rao - Bicycle 🚲)');
  console.log('   Super Admin:       9999999994');
  console.log('   National Head:     9999999995  (Vikram Nair)');
  console.log('   Regional Manager:  9999999996  (Deepa Krishnan)');
  console.log('   Support Agent:     9999999997  (Arjun Pillai)');

  console.log('\n🎟️  PROMO CODES:');
  console.log('   FIRST50    → 50% off (max ₹100) min order ₹99');
  console.log('   FREEDEL    → Free delivery min order ₹199');
  console.log('   SAVE30     → Flat ₹30 off min order ₹149');
  console.log('   CASHBACK10 → 10% cashback on pharmacy');

  console.log('\n════════════════════════════════════════════════════\n');

  // Close connection cleanly
  await mongoose.connection.close();
  console.log('✅ Connection closed. Seed complete!');
  process.exit(0);
}

// ─── Execute ──────────────────────────────────────────────────────────────────
seed().catch(err => {
  console.error('\n❌ SEED FAILED:', err.message);
  console.error(err.stack);
  mongoose.connection.close().finally(() => process.exit(1));
});