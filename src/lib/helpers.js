/**
 * General Helper Functions
 * Utility functions used across the application
 */

// ─── String Helpers ───────────────────────────────────────────────────────────

/**
 * Generate a URL-friendly slug from a string
 * "Burger Palace" → "burger-palace"
 */
export function generateSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')    // Remove special chars
    .replace(/[\s_-]+/g, '-')   // Replace spaces with hyphens
    .replace(/^-+|-+$/g, '');   // Remove leading/trailing hyphens
}

/**
 * Generate unique order number
 * Format: QD-{timestamp36}-{random4}
 * e.g., QD-LB8X2K-A3F1
 */
export function generateOrderNumber() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random    = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `QD-${timestamp}-${random}`;
}

/**
 * Generate ticket number for support
 * Format: TKT-{timestamp}-{random}
 */
export function generateTicketNumber() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random    = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `TKT-${timestamp}-${random}`;
}

/**
 * Generate referral code from user name
 * "Priya Sharma" → "PRI7X2K"
 */
export function generateReferralCode(name = '') {
  const prefix = name.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}${random}`;
}

/**
 * Truncate text to max length with ellipsis
 */
export function truncate(text, maxLength = 100) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

/**
 * Capitalize first letter of each word
 */
export function titleCase(text) {
  if (!text) return '';
  return text.replace(/\w\S*/g, word =>
    word.charAt(0).toUpperCase() + word.substring(1).toLowerCase()
  );
}

/**
 * Sanitize user input - remove HTML tags and trim
 */
export function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  return input
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .trim();
}

// ─── Number Helpers ───────────────────────────────────────────────────────────

/**
 * Format number as Indian Rupee
 * 1500 → "₹1,500"
 * 15000 → "₹15,000"
 */
export function formatPrice(amount) {
  if (amount === null || amount === undefined) return '₹0';

  return new Intl.NumberFormat('en-IN', {
    style:    'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}

/**
 * Format large numbers with K, L, Cr suffix
 * 1500 → "1.5K"
 * 150000 → "1.5L"
 * 15000000 → "1.5Cr"
 */
export function formatNumber(num) {
  if (num >= 10000000) return `${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000)   return `${(num / 100000).toFixed(1)}L`;
  if (num >= 1000)     return `${(num / 1000).toFixed(1)}K`;
  return String(num);
}

/**
 * Calculate percentage
 */
export function calcPercent(value, total) {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

/**
 * Clamp a number between min and max
 */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Round to 2 decimal places
 */
export function round2(num) {
  return Math.round(num * 100) / 100;
}

// ─── Date Helpers ─────────────────────────────────────────────────────────────

/**
 * Format date for display
 * Returns "Today", "Yesterday", or formatted date
 */
export function formatDate(date) {
  if (!date) return '';

  const d     = new Date(date);
  const now   = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const inputDay  = new Date(d.getFullYear(), d.getMonth(), d.getDate());

  if (inputDay.getTime() === today.getTime())     return 'Today';
  if (inputDay.getTime() === yesterday.getTime()) return 'Yesterday';

  return d.toLocaleDateString('en-IN', {
    day:   'numeric',
    month: 'short',
    year:  d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
}

/**
 * Format time for display
 * "2:35 PM"
 */
export function formatTime(date) {
  if (!date) return '';
  return new Date(date).toLocaleTimeString('en-IN', {
    hour:   '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

/**
 * Format date + time
 * "Today, 2:35 PM"
 */
export function formatDateTime(date) {
  if (!date) return '';
  return `${formatDate(date)}, ${formatTime(date)}`;
}

/**
 * Get relative time string
 * "2 minutes ago", "3 hours ago", "yesterday"
 */
export function timeAgo(date) {
  if (!date) return '';

  const now     = new Date();
  const then    = new Date(date);
  const diffMs  = now - then;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr  = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60)  return 'just now';
  if (diffMin < 60)  return `${diffMin} min${diffMin > 1 ? 's' : ''} ago`;
  if (diffHr  < 24)  return `${diffHr} hr${diffHr > 1 ? 's' : ''} ago`;
  if (diffDay < 7)   return `${diffDay} day${diffDay > 1 ? 's' : ''} ago`;

  return formatDate(date);
}

/**
 * Check if store is currently open
 */
export function isStoreOpen(workingHours) {
  if (!workingHours) return false;

  const now = new Date();
  const day = ['sun','mon','tue','wed','thu','fri','sat'][now.getDay()];

  // Check if today is a working day
  if (!workingHours.days?.includes(day)) return false;

  // Parse opening and closing times
  const [openHr,  openMin]  = (workingHours.opening || '08:00').split(':').map(Number);
  const [closeHr, closeMin] = (workingHours.closing  || '22:00').split(':').map(Number);

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes    = openHr  * 60 + openMin;
  const closeMinutes   = closeHr * 60 + closeMin;

  return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
}

// ─── Validation Helpers ───────────────────────────────────────────────────────

/**
 * Validate Indian phone number
 * Must be 10 digits starting with 6-9
 */
export function isValidPhone(phone) {
  const cleaned = phone?.replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(cleaned || '');
}

/**
 * Validate email address
 */
export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '');
}

/**
 * Validate pincode (6 digits)
 */
export function isValidPincode(pincode) {
  return /^\d{6}$/.test(pincode || '');
}

/**
 * Validate OTP (6 digits)
 */
export function isValidOTP(otp) {
  return /^\d{6}$/.test(otp || '');
}

/**
 * Clean phone number - remove country code and spaces
 * "+91 98765 43210" → "9876543210"
 */
export function cleanPhone(phone) {
  if (!phone) return '';
  let cleaned = phone.replace(/\D/g, '');
  // Remove +91 or 0 prefix
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.substring(2);
  }
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = cleaned.substring(1);
  }
  return cleaned;
}

// ─── Array Helpers ────────────────────────────────────────────────────────────

/**
 * Group array items by a key
 * groupBy([{cat:'food',...},{cat:'food',...},{cat:'grocery',...}], 'cat')
 * → { food: [...], grocery: [...] }
 */
export function groupBy(array, key) {
  return array.reduce((groups, item) => {
    const groupKey = typeof key === 'function' ? key(item) : item[key];
    if (!groups[groupKey]) groups[groupKey] = [];
    groups[groupKey].push(item);
    return groups;
  }, {});
}

/**
 * Remove duplicates from array by key
 */
export function uniqueBy(array, key) {
  const seen = new Set();
  return array.filter(item => {
    const k = item[key];
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Chunk array into smaller arrays
 * chunk([1,2,3,4,5], 2) → [[1,2],[3,4],[5]]
 */
export function chunk(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

// ─── Object Helpers ───────────────────────────────────────────────────────────

/**
 * Pick specific keys from object
 * pick({a:1, b:2, c:3}, ['a','c']) → {a:1, c:3}
 */
export function pick(obj, keys) {
  return keys.reduce((acc, key) => {
    if (key in obj) acc[key] = obj[key];
    return acc;
  }, {});
}

/**
 * Omit specific keys from object
 */
export function omit(obj, keys) {
  const result = { ...obj };
  keys.forEach(key => delete result[key]);
  return result;
}

/**
 * Deep clone an object
 */
export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// ─── API Helpers ──────────────────────────────────────────────────────────────

/**
 * Parse pagination params from URL search params
 */
export function parsePagination(searchParams) {
  const page  = Math.max(1, parseInt(searchParams.get('page')  || '1'));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')));
  const skip  = (page - 1) * limit;

  return { page, limit, skip };
}

/**
 * Build pagination metadata for API response
 */
export function buildPaginationMeta(total, page, limit) {
  const totalPages  = Math.ceil(total / limit);
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;

  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage,
    hasPrevPage
  };
}

/**
 * Parse sort params from URL
 * "price_asc" → { price: 1 }
 * "createdAt_desc" → { createdAt: -1 }
 */
export function parseSort(sortParam, allowedFields = []) {
  if (!sortParam) return { createdAt: -1 };

  const parts = sortParam.split('_');
  const dir   = parts.pop(); // last part is direction
  const field = parts.join('_');

  if (allowedFields.length > 0 && !allowedFields.includes(field)) {
    return { createdAt: -1 };
  }

  return { [field]: dir === 'asc' ? 1 : -1 };
}

/**
 * Standard API success response
 */
export function apiSuccess(data, message = 'Success', meta = null) {
  const response = { success: true, data, message, error: null };
  if (meta) response.meta = meta;
  return Response.json(response);
}

/**
 * Standard API error response
 */
export function apiError(message, status = 400) {
  return Response.json(
    { success: false, data: null, message, error: message },
    { status }
  );
}