/**
 * Mock Data for Development
 * Used when DB is not available or for UI development
 * All data matches the MongoDB schema exactly
 */

// ─── Mock Stores ──────────────────────────────────────────────────────────────
export const mockStores = [
  {
    _id: 'store_001',
    name: 'Burger Palace',
    slug: 'burger-palace-koramangala',
    category: 'food',
    description: 'Juicy burgers, crispy fries, and refreshing shakes!',
    imageUrl: null,
    imageEmoji: '🍔',
    address: '45, Koramangala 5th Block, Bangalore',
    city: 'Bangalore',
    rating: 4.5,
    totalRatings: 234,
    deliveryFee: 30,
    avgPrepTime: 25,
    minOrderAmount: 99,
    isOpen: true,
    isApproved: true,
    isFeatured: true,
    totalOrders: 1247,
    tags: ['burgers', 'fast food', 'shakes'],
    workingHours: { opening: '10:00', closing: '23:00' },
    location: { coordinates: [77.6139, 12.9310] }
  },
  {
    _id: 'store_002',
    name: 'Fresh Mart Grocery',
    slug: 'fresh-mart-grocery-hsr',
    category: 'grocery',
    description: 'Fresh produce, dairy, bakery delivered in 15 mins!',
    imageUrl: null,
    imageEmoji: '🛒',
    address: '78, HSR Layout Sector 2, Bangalore',
    city: 'Bangalore',
    rating: 4.3,
    totalRatings: 189,
    deliveryFee: 25,
    avgPrepTime: 15,
    minOrderAmount: 49,
    isOpen: true,
    isApproved: true,
    isFeatured: false,
    totalOrders: 892,
    tags: ['grocery', 'dairy', 'fresh'],
    workingHours: { opening: '07:00', closing: '22:00' },
    location: { coordinates: [77.6369, 12.9116] }
  },
  {
    _id: 'store_003',
    name: 'PharmaCare',
    slug: 'pharmacare-indiranagar',
    category: 'pharmacy',
    description: 'Medicines, vitamins, health products delivered safely.',
    imageUrl: null,
    imageEmoji: '💊',
    address: '23, CMH Road, Indiranagar, Bangalore',
    city: 'Bangalore',
    rating: 4.7,
    totalRatings: 156,
    deliveryFee: 20,
    avgPrepTime: 10,
    minOrderAmount: 0,
    isOpen: true,
    isApproved: true,
    isFeatured: true,
    totalOrders: 623,
    tags: ['medicines', 'pharmacy', 'health'],
    workingHours: { opening: '08:00', closing: '22:00' },
    location: { coordinates: [77.6408, 12.9784] }
  },
  {
    _id: 'store_004',
    name: "Nature's Basket",
    slug: 'natures-basket-koramangala',
    category: 'grocery',
    description: 'Premium organic fruits, vegetables, and natural products.',
    imageUrl: null,
    imageEmoji: '🥗',
    address: '67, 80 Feet Road, Koramangala, Bangalore',
    city: 'Bangalore',
    rating: 4.2,
    totalRatings: 98,
    deliveryFee: 25,
    avgPrepTime: 20,
    minOrderAmount: 99,
    isOpen: true,
    isApproved: true,
    isFeatured: false,
    totalOrders: 445,
    tags: ['organic', 'fruits', 'vegetables'],
    workingHours: { opening: '09:00', closing: '21:00' },
    location: { coordinates: [77.6220, 12.9370] }
  },
  {
    _id: 'store_005',
    name: 'QuickBite Restaurant',
    slug: 'quickbite-restaurant-hsr',
    category: 'food',
    description: 'North Indian and South Indian cuisine. Home-style cooking.',
    imageUrl: null,
    imageEmoji: '🍛',
    address: '34, 27th Main, HSR Layout, Bangalore',
    city: 'Bangalore',
    rating: 4.4,
    totalRatings: 312,
    deliveryFee: 35,
    avgPrepTime: 30,
    minOrderAmount: 149,
    isOpen: false,
    isApproved: true,
    isFeatured: false,
    totalOrders: 789,
    tags: ['thali', 'biryani', 'north indian'],
    workingHours: { opening: '09:00', closing: '22:00' },
    location: { coordinates: [77.6350, 12.9130] }
  },
  {
    _id: 'store_006',
    name: 'City Courier Hub',
    slug: 'city-courier-hub-whitefield',
    category: 'courier',
    description: 'Fast and reliable parcel delivery. Same-day within city.',
    imageUrl: null,
    imageEmoji: '📦',
    address: '12, EPIP Zone, Whitefield, Bangalore',
    city: 'Bangalore',
    rating: 4.6,
    totalRatings: 78,
    deliveryFee: 50,
    avgPrepTime: 5,
    minOrderAmount: 49,
    isOpen: true,
    isApproved: true,
    isFeatured: false,
    totalOrders: 234,
    tags: ['courier', 'parcel', 'same-day'],
    workingHours: { opening: '07:00', closing: '21:00' },
    location: { coordinates: [77.7480, 12.9698] }
  }
];

// ─── Mock Products ────────────────────────────────────────────────────────────
export const mockProducts = {
  store_001: [
    { _id: 'prod_001', storeId: 'store_001', name: 'Classic Burger', category: 'burgers', imageEmoji: '🍔', price: 149, mrp: 179, weightKg: 0.3, stockQty: 50, isAvailable: true, isVeg: false, isFeatured: true, totalSold: 1245 },
    { _id: 'prod_002', storeId: 'store_001', name: 'Cheese Pizza 8"', category: 'pizza', imageEmoji: '🍕', price: 249, mrp: 299, weightKg: 0.4, stockQty: 30, isAvailable: true, isVeg: true, isFeatured: true, totalSold: 876 },
    { _id: 'prod_003', storeId: 'store_001', name: 'French Fries', category: 'sides', imageEmoji: '🍟', price: 89, mrp: 99, weightKg: 0.2, stockQty: 100, isAvailable: true, isVeg: true, isFeatured: false, totalSold: 2134 },
    { _id: 'prod_004', storeId: 'store_001', name: 'Chocolate Shake', category: 'drinks', imageEmoji: '🥤', price: 129, mrp: 149, weightKg: 0.4, stockQty: 40, isAvailable: true, isVeg: true, isFeatured: false, totalSold: 567 },
    { _id: 'prod_005', storeId: 'store_001', name: 'Chicken Wings', category: 'starters', imageEmoji: '🍗', price: 199, mrp: 229, weightKg: 0.35, stockQty: 25, isAvailable: true, isVeg: false, isFeatured: false, totalSold: 445 }
  ],
  store_002: [
    { _id: 'prod_006', storeId: 'store_002', name: 'Amul Full Cream Milk 1L', category: 'dairy', imageEmoji: '🥛', price: 68, mrp: 72, weightKg: 1.0, stockQty: 200, isAvailable: true, isVeg: true, totalSold: 3456 },
    { _id: 'prod_007', storeId: 'store_002', name: 'Brown Bread', category: 'bakery', imageEmoji: '🍞', price: 45, mrp: 50, weightKg: 0.4, stockQty: 3, isAvailable: true, isVeg: true, totalSold: 1234 },
    { _id: 'prod_008', storeId: 'store_002', name: 'Farm Fresh Eggs 12pc', category: 'dairy', imageEmoji: '🥚', price: 89, mrp: 99, weightKg: 0.7, stockQty: 80, isAvailable: true, isVeg: true, totalSold: 876 },
    { _id: 'prod_009', storeId: 'store_002', name: 'Amul Butter 100g', category: 'dairy', imageEmoji: '🧈', price: 52, mrp: 58, weightKg: 0.15, stockQty: 60, isAvailable: true, isVeg: true, totalSold: 654 },
    { _id: 'prod_010', storeId: 'store_002', name: 'Basmati Rice 1kg', category: 'grains', imageEmoji: '🌾', price: 120, mrp: 135, weightKg: 1.0, stockQty: 150, isAvailable: true, isVeg: true, totalSold: 543 }
  ],
  store_003: [
    { _id: 'prod_011', storeId: 'store_003', name: 'Paracetamol 500mg', category: 'medicines', imageEmoji: '💊', price: 25, mrp: 30, weightKg: 0.05, stockQty: 500, isAvailable: true, totalSold: 2345 },
    { _id: 'prod_012', storeId: 'store_003', name: 'Vitamin C Tablets', category: 'vitamins', imageEmoji: '🍊', price: 89, mrp: 99, weightKg: 0.08, stockQty: 200, isAvailable: true, totalSold: 876 },
    { _id: 'prod_013', storeId: 'store_003', name: 'Hand Sanitizer 200ml', category: 'hygiene', imageEmoji: '🧴', price: 79, mrp: 89, weightKg: 0.25, stockQty: 4, isAvailable: true, totalSold: 1234 },
    { _id: 'prod_014', storeId: 'store_003', name: 'N95 Face Mask 5pc', category: 'protection', imageEmoji: '😷', price: 149, mrp: 175, weightKg: 0.15, stockQty: 100, isAvailable: true, totalSold: 567 },
    { _id: 'prod_015', storeId: 'store_003', name: 'Dettol Liquid 200ml', category: 'hygiene', imageEmoji: '🧼', price: 99, mrp: 115, weightKg: 0.25, stockQty: 80, isAvailable: true, totalSold: 789 }
  ]
};

// ─── Mock Orders ──────────────────────────────────────────────────────────────
export const mockOrders = [
  {
    _id: 'order_001',
    orderNumber: 'QD-LB8X2K-A3F1',
    status: 'out_for_delivery',
    storeName: 'Burger Palace',
    storeEmoji: '🍔',
    items: [
      { name: 'Classic Burger', qty: 2, price: 149, imageEmoji: '🍔' },
      { name: 'French Fries',   qty: 1, price: 89,  imageEmoji: '🍟' }
    ],
    totalAmount: 422,
    estimatedDeliveryMin: 15,
    riderName: 'Ravi Kumar',
    riderPhone: '9999999993',
    createdAt: new Date(Date.now() - 45 * 60000)
  },
  {
    _id: 'order_002',
    orderNumber: 'QD-LB8X2K-B4G2',
    status: 'delivered',
    storeName: 'Fresh Mart Grocery',
    storeEmoji: '🛒',
    items: [
      { name: 'Amul Milk 1L', qty: 2, price: 68,  imageEmoji: '🥛' },
      { name: 'Basmati Rice', qty: 1, price: 120, imageEmoji: '🌾' }
    ],
    totalAmount: 288,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60000),
    isRated: true,
    storeRating: 4
  },
  {
    _id: 'order_003',
    orderNumber: 'QD-LB8X2K-C5H3',
    status: 'preparing',
    storeName: 'PharmaCare',
    storeEmoji: '💊',
    items: [
      { name: 'Paracetamol', qty: 2, price: 25, imageEmoji: '💊' },
      { name: 'Vitamin C',   qty: 1, price: 89, imageEmoji: '🍊' }
    ],
    totalAmount: 164,
    estimatedDeliveryMin: 25,
    createdAt: new Date(Date.now() - 20 * 60000)
  }
];

// ─── Mock Admin Dashboard Stats ───────────────────────────────────────────────
export const mockDashboardStats = {
  today: {
    orders:   127,
    revenue:  48520,
    riders:   34,
    newUsers: 23
  },
  trends: {
    orders:   +12.5,
    revenue:  +8.3,
    riders:   +2.1,
    newUsers: +15.7
  },
  recentOrders: mockOrders,
  topStores: [
    { name: 'Burger Palace', orders: 45, revenue: 12500, rating: 4.5 },
    { name: 'Fresh Mart',    orders: 38, revenue: 8200,  rating: 4.3 },
    { name: 'PharmaCare',    orders: 22, revenue: 4800,  rating: 4.7 }
  ],
  riderStats: {
    online:    12,
    offline:   22,
    onDelivery: 8
  }
};

// ─── Mock Promo Codes ─────────────────────────────────────────────────────────
export const mockPromoCodes = [
  {
    _id: 'promo_001',
    code: 'FIRST50',
    type: 'percentage',
    value: 50,
    minOrderAmount: 99,
    maxDiscount: 100,
    description: '50% off on your first order',
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    _id: 'promo_002',
    code: 'FREEDEL',
    type: 'free_delivery',
    value: 100,
    minOrderAmount: 199,
    description: 'Free delivery on orders above ₹199',
    expiresAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    isActive: true
  },
  {
    _id: 'promo_003',
    code: 'SAVE30',
    type: 'flat',
    value: 30,
    minOrderAmount: 149,
    description: 'Flat ₹30 off on any order',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    isActive: true
  }
];

// ─── Mock Notifications ───────────────────────────────────────────────────────
export const mockNotifications = [
  {
    _id: 'notif_001',
    title: 'Order Out for Delivery! 🏍️',
    message: 'Your order from Burger Palace is on the way. ETA: 15 mins',
    type: 'order',
    isRead: false,
    createdAt: new Date(Date.now() - 10 * 60000)
  },
  {
    _id: 'notif_002',
    title: 'Special Offer 🎉',
    message: 'Use SAVE30 for ₹30 off your next order!',
    type: 'promo',
    isRead: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60000)
  },
  {
    _id: 'notif_003',
    title: 'Order Delivered ✅',
    message: 'Your order from Fresh Mart was delivered. Rate your experience!',
    type: 'order',
    isRead: true,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60000)
  }
];

// ─── Mock Riders ──────────────────────────────────────────────────────────────
export const mockRiders = [
  {
    _id: 'rider_001',
    name: 'Ravi Kumar',
    phone: '9999999993',
    vehicleType: 'scooty',
    vehicleNumber: 'KA01AB1234',
    isOnline: true,
    isAvailable: true,
    score: 92,
    totalDeliveries: 1247,
    avgRating: 4.7,
    acceptanceRate: 94,
    onTimeRate: 91,
    tier: { label: '🏆 Elite', color: 'text-yellow-500' },
    currentLocation: { coordinates: [77.6197, 12.9352] },
    totalEarnings: 87290
  },
  {
    _id: 'rider_002',
    name: 'Amit Shah',
    phone: '9999999000',
    vehicleType: 'bike',
    vehicleNumber: 'KA02CD5678',
    isOnline: false,
    isAvailable: false,
    score: 78,
    totalDeliveries: 634,
    avgRating: 4.3,
    acceptanceRate: 82,
    onTimeRate: 79,
    tier: { label: '🥈 Good', color: 'text-blue-500' },
    totalEarnings: 44380
  },
  {
    _id: 'rider_003',
    name: 'Suresh Rao',
    phone: '9999999001',
    vehicleType: 'bicycle',
    isOnline: true,
    isAvailable: true,
    score: 65,
    totalDeliveries: 189,
    avgRating: 3.9,
    acceptanceRate: 71,
    onTimeRate: 68,
    tier: { label: '🥉 Average', color: 'text-green-500' },
    totalEarnings: 13230
  }
];