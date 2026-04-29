/**
 * Application-wide Constants
 * Single source of truth for all magic numbers and strings
 * Updated: Routes now use portal URL prefixes
 */

// ─── App Info ─────────────────────────────────────────────────────────────────
export const APP_NAME        = 'QuickDrop';
export const APP_TAGLINE     = 'Deliver Anything, Anywhere';
export const APP_VERSION     = '1.0.0';
export const SUPPORT_EMAIL   = 'support@quickdrop.in';
export const SUPPORT_PHONE   = '1800-123-4567';

// ─── User Roles ───────────────────────────────────────────────────────────────
export const ROLES = {
  CUSTOMER:         'customer',
  STORE_OWNER:      'store_owner',
  RIDER:            'rider',
  SUPER_ADMIN:      'super_admin',
  NATIONAL_HEAD:    'national_head',
  ZONAL_HEAD:       'zonal_head',
  REGIONAL_MANAGER: 'regional_manager',
  AREA_MANAGER:     'area_manager',
  SUPPORT_AGENT:    'support_agent'
};

// ─── Role → Home Page mapping ─────────────────────────────────────────────────
// Where to redirect after login based on role
export const ROLE_HOME_ROUTES = {
  customer:         '/home',
  store_owner:      '/store/dashboard',
  rider:            '/rider/home',
  super_admin:      '/admin/dashboard',
  national_head:    '/admin/dashboard',
  zonal_head:       '/admin/dashboard',
  regional_manager: '/regional/dashboard',
  area_manager:     '/regional/dashboard',
  support_agent:    '/support/dashboard'
};

// ─── Store Categories ─────────────────────────────────────────────────────────
export const STORE_CATEGORIES = [
  {
    id:          'food',
    label:       'Food',
    emoji:       '🍔',
    description: 'Restaurants & Fast Food',
    color:       'bg-orange-100 text-orange-700',
    gradient:    'from-orange-400 to-red-500'
  },
  {
    id:          'grocery',
    label:       'Grocery',
    emoji:       '🛒',
    description: 'Supermarkets & Kirana',
    color:       'bg-green-100 text-green-700',
    gradient:    'from-green-400 to-emerald-500'
  },
  {
    id:          'pharmacy',
    label:       'Pharmacy',
    emoji:       '💊',
    description: 'Medicine & Healthcare',
    color:       'bg-blue-100 text-blue-700',
    gradient:    'from-blue-400 to-cyan-500'
  },
  {
    id:          'courier',
    label:       'Courier',
    emoji:       '📦',
    description: 'Parcel & Documents',
    color:       'bg-purple-100 text-purple-700',
    gradient:    'from-purple-400 to-violet-500'
  }
];

// ─── Order Statuses ───────────────────────────────────────────────────────────
export const ORDER_STATUSES = {
  PENDING:           'pending',
  ACCEPTED:          'accepted',
  PREPARING:         'preparing',
  READY:             'ready',
  RIDER_ASSIGNED:    'rider_assigned',
  PICKED_UP:         'picked_up',
  OUT_FOR_DELIVERY:  'out_for_delivery',
  DELIVERED:         'delivered',
  CANCELLED:         'cancelled',
  REFUNDED:          'refunded'
};

// ─── Order Status Display Config ──────────────────────────────────────────────
export const ORDER_STATUS_CONFIG = {
  pending: {
    label:       'Order Placed',
    color:       'text-yellow-600',
    bgColor:     'bg-yellow-50',
    emoji:       '⏳',
    description: 'Waiting for store to accept'
  },
  accepted: {
    label:       'Accepted',
    color:       'text-blue-600',
    bgColor:     'bg-blue-50',
    emoji:       '✅',
    description: 'Store accepted your order'
  },
  preparing: {
    label:       'Preparing',
    color:       'text-orange-600',
    bgColor:     'bg-orange-50',
    emoji:       '👨‍🍳',
    description: 'Store is preparing your order'
  },
  ready: {
    label:       'Ready for Pickup',
    color:       'text-purple-600',
    bgColor:     'bg-purple-50',
    emoji:       '📦',
    description: 'Order ready, finding a rider'
  },
  rider_assigned: {
    label:       'Rider Assigned',
    color:       'text-indigo-600',
    bgColor:     'bg-indigo-50',
    emoji:       '🏍️',
    description: 'Rider is heading to the store'
  },
  picked_up: {
    label:       'Picked Up',
    color:       'text-cyan-600',
    bgColor:     'bg-cyan-50',
    emoji:       '🛵',
    description: 'Rider picked up your order'
  },
  out_for_delivery: {
    label:       'Out for Delivery',
    color:       'text-teal-600',
    bgColor:     'bg-teal-50',
    emoji:       '🚀',
    description: 'On the way to you!'
  },
  delivered: {
    label:       'Delivered',
    color:       'text-green-600',
    bgColor:     'bg-green-50',
    emoji:       '🎉',
    description: 'Order delivered successfully'
  },
  cancelled: {
    label:       'Cancelled',
    color:       'text-red-600',
    bgColor:     'bg-red-50',
    emoji:       '❌',
    description: 'Order was cancelled'
  },
  refunded: {
    label:       'Refunded',
    color:       'text-gray-600',
    bgColor:     'bg-gray-50',
    emoji:       '💰',
    description: 'Refund has been processed'
  }
};

// ─── Payment Methods ──────────────────────────────────────────────────────────
export const PAYMENT_METHODS = [
  {
    id:          'razorpay',
    label:       'Pay Online',
    emoji:       '💳',
    description: 'UPI, Card, Net Banking'
  },
  {
    id:          'wallet',
    label:       'Wallet',
    emoji:       '👛',
    description: 'Use QuickDrop wallet balance'
  },
  {
    id:          'cod',
    label:       'Cash on Delivery',
    emoji:       '💵',
    description: 'Pay when delivered'
  }
];

// ─── Vehicle Types ────────────────────────────────────────────────────────────
export const VEHICLE_TYPES = [
  { id: 'bicycle',       label: 'Bicycle', emoji: '🚲' },
  { id: 'scooty',        label: 'Scooty',  emoji: '🛵' },
  { id: 'bike',          label: 'Bike',    emoji: '🏍️' },
  { id: 'three_wheeler', label: 'Auto',    emoji: '🛺' },
  { id: 'four_wheeler',  label: 'Car',     emoji: '🚗' }
];

// ─── Cancellation Reasons ─────────────────────────────────────────────────────
export const CANCELLATION_REASONS = [
  'Changed my mind',
  'Wrong address entered',
  'Duplicate order placed',
  'Found a better deal elsewhere',
  'Delivery time too long',
  'Item not available',
  'Payment issue',
  'Other'
];

// ─── Support Ticket Categories ────────────────────────────────────────────────
export const TICKET_CATEGORIES = [
  { id: 'order_not_delivered', label: 'Order Not Delivered', emoji: '📦' },
  { id: 'wrong_items',         label: 'Wrong Items',         emoji: '❌' },
  { id: 'payment_issue',       label: 'Payment Issue',       emoji: '💳' },
  { id: 'refund',              label: 'Refund Request',      emoji: '💰' },
  { id: 'rider_complaint',     label: 'Rider Complaint',     emoji: '🏍️' },
  { id: 'store_complaint',     label: 'Store Complaint',     emoji: '🏪' },
  { id: 'app_issue',           label: 'App Issue',           emoji: '📱' },
  { id: 'other',               label: 'Other',               emoji: '💬' }
];

// ─── Notification Types ───────────────────────────────────────────────────────
export const NOTIFICATION_TYPES = {
  ORDER:   'order',
  PROMO:   'promo',
  SYSTEM:  'system',
  RIDER:   'rider',
  PAYMENT: 'payment',
  SUPPORT: 'support'
};

// ─── Time Constants ───────────────────────────────────────────────────────────
export const TIME = {
  OTP_EXPIRY_SECONDS:    60,
  OTP_RESEND_SECONDS:    30,
  ACCESS_TOKEN_MS:       15 * 60 * 1000,           // 15 min
  REFRESH_TOKEN_MS:      7  * 24 * 60 * 60 * 1000, // 7 days
  RIDER_REQUEST_TIMEOUT: 30 * 1000,                 // 30 sec
  ORDER_ACCEPT_TIMEOUT:  5  * 60 * 1000,            // 5 min
  CACHE_SHORT:           2  * 60,                   // 2 min  (Redis TTL)
  CACHE_MEDIUM:          5  * 60,                   // 5 min
  CACHE_LONG:            10 * 60,                   // 10 min
  CACHE_DAY:             24 * 60 * 60               // 24 hours
};

// ─── Pagination ───────────────────────────────────────────────────────────────
export const PAGINATION = {
  DEFAULT_PAGE:      1,
  DEFAULT_LIMIT:     20,
  MAX_LIMIT:         100,
  STORES_PER_PAGE:   12,
  ORDERS_PER_PAGE:   10,
  PRODUCTS_PER_PAGE: 20
};

// ─── Distance & Geo ───────────────────────────────────────────────────────────
export const GEO = {
  DEFAULT_SEARCH_RADIUS_KM: 5,
  MAX_DELIVERY_RADIUS_KM:   10,
  RIDER_SEARCH_RADIUS_KM:   3,
  EARTH_RADIUS_KM:          6371
};

// ─── Platform Fees (defaults — overridden by Settings collection) ─────────────
export const DEFAULT_FEES = {
  BASE_DELIVERY_FEE:  20,
  PER_KM_RATE:        5,
  PLATFORM_FEE:       5,
  FOOD_COMMISSION:    20,
  GROCERY_COMMISSION: 15,
  PHARMACY_COMMISSION:12,
  COURIER_COMMISSION: 18,
  SURGE_MULTIPLIER:   1.5
};

// ─── Image Placeholders ───────────────────────────────────────────────────────
export const PLACEHOLDERS = {
  STORE:   '/images/store-placeholder.png',
  PRODUCT: '/images/product-placeholder.png',
  AVATAR:  '/images/avatar-placeholder.png',
  COVER:   '/images/cover-placeholder.png'
};

// ─── Routes ───────────────────────────────────────────────────────────────────
// All portal routes now use URL prefixes to avoid Next.js path conflicts
export const ROUTES = {
  // ── Public ──────────────────────────────────────────────────────────────
  HOME:     '/',
  LOGIN:    '/login',
  REGISTER: '/register',

  // ── Customer portal (no prefix — direct top-level paths) ────────────────
  CUSTOMER_HOME:     '/home',
  CUSTOMER_SEARCH:   '/search',
  CUSTOMER_STORES:   '/stores',
  CUSTOMER_CART:     '/cart',
  CUSTOMER_CHECKOUT: '/checkout',
  CUSTOMER_ORDERS:   '/orders',
  CUSTOMER_PROFILE:  '/profile',
  CUSTOMER_WALLET:   '/wallet',
  CUSTOMER_OFFERS:   '/offers',
  CUSTOMER_TRACKING: '/tracking',

  // ── Admin portal (/admin/* prefix) ──────────────────────────────────────
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_USERS:     '/admin/users',
  ADMIN_STORES:    '/admin/stores',
  ADMIN_RIDERS:    '/admin/riders',
  ADMIN_ORDERS:    '/admin/orders',
  ADMIN_REGIONS:   '/admin/regions',
  ADMIN_PAYMENTS:  '/admin/payments',
  ADMIN_ANALYTICS: '/admin/analytics',
  ADMIN_SUPPORT:   '/admin/support',
  ADMIN_SETTINGS:  '/admin/settings',

  // ── Store portal (/store/* prefix) ──────────────────────────────────────
  STORE_DASHBOARD: '/store/dashboard',
  STORE_PRODUCTS:  '/store/products',
  STORE_ORDERS:    '/store/orders',
  STORE_EARNINGS:  '/store/earnings',
  STORE_INVENTORY: '/store/inventory',
  STORE_SETTINGS:  '/store/settings',

  // ── Rider portal (/rider/* prefix) ──────────────────────────────────────
  RIDER_HOME:    '/rider/home',
  RIDER_ACTIVE:  '/rider/active-order',
  RIDER_EARN:    '/rider/earnings',
  RIDER_HISTORY: '/rider/history',
  RIDER_PROFILE: '/rider/profile',

  // ── Regional portal (/regional/* prefix) ────────────────────────────────
  REGIONAL_DASHBOARD: '/regional/dashboard',
  REGIONAL_STORES:    '/regional/stores',
  REGIONAL_RIDERS:    '/regional/riders',
  REGIONAL_ORDERS:    '/regional/orders',

  // ── Support portal (/support/* prefix) ──────────────────────────────────
  SUPPORT_DASHBOARD: '/support/dashboard',
  SUPPORT_TICKETS:   '/support/tickets',

  // ── API endpoints (unchanged) ────────────────────────────────────────────
  API_AUTH:          '/api/auth',
  API_ORDERS:        '/api/orders',
  API_STORES:        '/api/stores',
  API_RIDERS:        '/api/riders',
  API_USERS:         '/api/users',
  API_SEARCH:        '/api/search',
  API_CART:          '/api/cart',
  API_PAYMENTS:      '/api/payments',
  API_TRACKING:      '/api/tracking',
  API_NOTIFICATIONS: '/api/notifications',
  API_UPLOAD:        '/api/upload',
  API_REGIONS:       '/api/regions',
  API_ADMIN:         '/api/admin',
  API_SUPPORT:       '/api/support/tickets',
  API_HEALTH:        '/api/health'
};

// ─── Redis Key Patterns ───────────────────────────────────────────────────────
export const REDIS_KEYS = {
  SESSION:         (userId)       => `session:${userId}`,
  OTP:             (phone)        => `otp:${phone}`,
  BLACKLIST:       (token)        => `blacklist:${token}`,
  RIDER_LOCATION:  (riderId)      => `rider:location:${riderId}`,
  RIDER_ONLINE:    'rider:online',
  RIDER_AVAILABLE: 'rider:available',
  ORDER_STATUS:    (orderId)      => `order:status:${orderId}`,
  ORDER_TRACKING:  (orderId)      => `order:tracking:${orderId}`,
  STORES_CACHE:    (regionId, cat)=> `stores:${regionId}:${cat}`,
  PRODUCTS_CACHE:  (storeId)      => `store:${storeId}:products`,
  STORE_STATS:     (storeId)      => `store:${storeId}:stats`,
  ADMIN_DASHBOARD: 'admin:dashboard',
  SETTINGS:        'settings:all',
  RATE_OTP:        (phone)        => `ratelimit:otp:${phone}`,
  RATE_API:        (ip)           => `ratelimit:api:${ip}`
};

// ─── Error Messages ───────────────────────────────────────────────────────────
export const ERRORS = {
  UNAUTHORIZED:    'Authentication required. Please login.',
  FORBIDDEN:       'You do not have permission to perform this action.',
  NOT_FOUND:       'The requested resource was not found.',
  VALIDATION:      'Please check your input and try again.',
  SERVER_ERROR:    'Something went wrong. Please try again later.',
  RATE_LIMITED:    'Too many requests. Please slow down.',
  INVALID_OTP:     'Invalid or expired OTP. Please try again.',
  PHONE_REQUIRED:  'Phone number is required.',
  STORE_CLOSED:    'This store is currently closed.',
  OUT_OF_STOCK:    'One or more items are out of stock.',
  MIN_ORDER:       'Order does not meet minimum order amount.',
  PAYMENT_FAILED:  'Payment failed. Please try again.',
  RIDER_NOT_FOUND: 'No rider available in your area. Please try again.'
};

// ─── Success Messages ─────────────────────────────────────────────────────────
export const SUCCESS = {
  OTP_SENT:         'OTP sent successfully to your phone.',
  LOGIN:            'Welcome back! You are now logged in.',
  REGISTER:         'Account created successfully!',
  ORDER_PLACED:     'Your order has been placed successfully!',
  ORDER_CANCELLED:  'Order cancelled successfully.',
  PAYMENT_SUCCESS:  'Payment successful!',
  PROFILE_UPDATED:  'Profile updated successfully.',
  ADDRESS_SAVED:    'Address saved successfully.',
  REVIEW_SUBMITTED: 'Thank you for your review!'
};