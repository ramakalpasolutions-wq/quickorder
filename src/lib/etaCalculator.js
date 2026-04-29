/**
 * ETA (Estimated Time of Arrival) Calculator
 * Calculates delivery time estimates and delivery fees
 * Uses distance, prep time, vehicle speed, and traffic factors
 */

import { VEHICLE_LIMITS } from './vehicleAssignment.js';

// ─── Traffic Factor by Hour ───────────────────────────────────────────────────
// Multiplier applied to travel time based on time of day
const TRAFFIC_FACTORS = {
  0:  1.0,  // 12am - no traffic
  1:  1.0,
  2:  1.0,
  3:  1.0,
  4:  1.0,
  5:  1.1,
  6:  1.2,  // 6am - morning starts
  7:  1.5,  // 7am - morning rush
  8:  1.8,  // 8am - peak morning rush
  9:  1.6,  // 9am - still heavy
  10: 1.2,
  11: 1.2,
  12: 1.3,  // 12pm - lunch rush
  13: 1.3,
  14: 1.1,
  15: 1.2,
  16: 1.3,  // 4pm - pre-evening rush
  17: 1.6,  // 5pm - evening rush starts
  18: 1.9,  // 6pm - peak evening rush
  19: 1.7,  // 7pm - still heavy
  20: 1.4,  // 8pm - dinner deliveries
  21: 1.3,
  22: 1.1,
  23: 1.0
};

// ─── Main ETA Calculator ──────────────────────────────────────────────────────

/**
 * Calculate full ETA for delivery
 *
 * Formula:
 *   totalTime = riderToStoreTime + prepTime + storeToCustomerTime
 *   Each travel segment multiplied by traffic factor
 *
 * @param {number} riderToStoreKm - Distance from rider to store
 * @param {number} prepTimeMin - Store preparation time in minutes
 * @param {number} storeToCustomerKm - Distance from store to customer
 * @param {string} vehicleType - Vehicle type for speed lookup
 * @param {Date} orderTime - When order was placed (for traffic factor)
 * @returns {Object} ETA breakdown in minutes
 */
export function calculateETA(
  riderToStoreKm,
  prepTimeMin,
  storeToCustomerKm,
  vehicleType    = 'scooty',
  orderTime      = new Date()
) {
  // Get vehicle speed
  const vehicle   = VEHICLE_LIMITS[vehicleType] || VEHICLE_LIMITS.scooty;
  const speedKmh  = vehicle.avgSpeedKmh;

  // Get current traffic factor
  const hour          = orderTime.getHours();
  const trafficFactor = TRAFFIC_FACTORS[hour] || 1.2;

  // Calculate each segment
  // Time = (distance / speed) × 60 to convert hours to minutes
  const riderArrivalMin    = (riderToStoreKm / speedKmh) * 60 * trafficFactor;
  const deliveryTravelMin  = (storeToCustomerKm / speedKmh) * 60 * trafficFactor;

  // Rider arrival and prep happen in parallel after order acceptance
  // Customer waits for: max(riderArrival, prepTime) + deliveryTravel
  const waitForPickupMin   = Math.max(riderArrivalMin, prepTimeMin);
  const totalMin           = waitForPickupMin + deliveryTravelMin;

  // Add small buffer for handoff, parking etc.
  const bufferMin = 2;
  const finalMin  = Math.ceil(totalMin + bufferMin);

  return {
    totalMin: finalMin,
    breakdown: {
      riderArrivalMin:   Math.ceil(riderArrivalMin),
      prepTimeMin:       Math.ceil(prepTimeMin),
      deliveryTravelMin: Math.ceil(deliveryTravelMin),
      bufferMin,
      trafficFactor
    },
    displayText: formatETADisplay(finalMin)
  };
}

/**
 * Simplified ETA for display when rider location is unknown
 * Uses average estimates
 */
export function calculateSimpleETA(
  storeToCustomerKm,
  prepTimeMin,
  vehicleType = 'scooty'
) {
  // Assume rider is ~1.5km from store on average
  const avgRiderToStoreKm = 1.5;

  return calculateETA(
    avgRiderToStoreKm,
    prepTimeMin,
    storeToCustomerKm,
    vehicleType
  );
}

/**
 * Format ETA for user display
 */
export function formatETADisplay(minutes) {
  if (minutes < 1)  return 'Less than 1 min';
  if (minutes < 60) return `${minutes} min${minutes > 1 ? 's' : ''}`;

  const hours = Math.floor(minutes / 60);
  const mins  = minutes % 60;

  if (mins === 0) return `${hours} hr${hours > 1 ? 's' : ''}`;
  return `${hours} hr ${mins} min`;
}

// ─── Distance Calculator ──────────────────────────────────────────────────────

/**
 * Calculate distance between two coordinates using Haversine formula
 * @returns Distance in kilometers
 */
export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R    = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return parseFloat((R * c).toFixed(2));
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

/**
 * Get bounding box for a center point and radius
 * Used for quick pre-filtering before precise distance calculation
 */
export function getBoundingBox(lat, lng, radiusKm) {
  const latDelta = radiusKm / 111; // 1 degree latitude ≈ 111 km
  const lngDelta = radiusKm / (111 * Math.cos(toRad(lat)));

  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta
  };
}

// ─── Delivery Fee Calculator ──────────────────────────────────────────────────

/**
 * Calculate delivery fee for an order
 *
 * Formula:
 *   fee = baseFee + (distanceKm × perKmRate) + weightSurcharge + surgeFee
 *
 * @param {number} distanceKm - Delivery distance
 * @param {number} weightKg - Total order weight
 * @param {Object} settings - Platform settings from DB
 * @param {boolean} isSurge - Whether surge pricing applies
 * @returns {Object} Fee breakdown
 */
export function calculateDeliveryFee(distanceKm, weightKg, settings = {}, isSurge = false) {
  // Default settings if not provided
  const baseFee       = settings.base_delivery_fee || 20;
  const perKmRate     = settings.per_km_rate        || 5;
  const surgeMultiplier = settings.surge_multiplier || 1.5;

  // Base + distance component
  const distanceFee = distanceKm * perKmRate;

  // Weight surcharge: extra ₹2 per kg above 5kg
  const weightSurcharge = weightKg > 5 ? Math.ceil((weightKg - 5) * 2) : 0;

  // Subtotal before surge
  const subtotal = baseFee + distanceFee + weightSurcharge;

  // Apply surge if applicable
  const surgeFee = isSurge ? Math.ceil(subtotal * (surgeMultiplier - 1)) : 0;

  const totalFee = Math.ceil(subtotal + surgeFee);

  return {
    totalFee,
    breakdown: {
      baseFee,
      distanceFee:    Math.ceil(distanceFee),
      weightSurcharge,
      surgeFee,
      isSurge,
      surgeMultiplier: isSurge ? surgeMultiplier : 1
    }
  };
}

/**
 * Check if surge pricing should apply
 * Surge during peak hours or when rider supply is low
 */
export function isSurgePricing(hour = new Date().getHours(), availableRiders = 10) {
  // Peak hours: 7-9am, 12-2pm, 6-9pm
  const peakHours = [7, 8, 12, 13, 18, 19, 20];
  const isPeakHour = peakHours.includes(hour);

  // Low rider supply
  const isLowSupply = availableRiders < 5;

  return isPeakHour || isLowSupply;
}

// ─── Live ETA Update ──────────────────────────────────────────────────────────

/**
 * Calculate remaining ETA for active delivery
 * Called periodically as rider location updates
 *
 * @param {Object} riderLocation - { lat, lng }
 * @param {Object} customerLocation - { lat, lng }
 * @param {string} vehicleType - Rider's vehicle
 * @returns {number} Remaining minutes
 */
export function calculateRemainingETA(riderLocation, customerLocation, vehicleType = 'scooty') {
  const distanceKm = calculateDistance(
    riderLocation.lat, riderLocation.lng,
    customerLocation.lat, customerLocation.lng
  );

  const vehicle   = VEHICLE_LIMITS[vehicleType] || VEHICLE_LIMITS.scooty;
  const hour      = new Date().getHours();
  const traffic   = TRAFFIC_FACTORS[hour] || 1.2;
  const travelMin = (distanceKm / vehicle.avgSpeedKmh) * 60 * traffic;

  return Math.max(1, Math.ceil(travelMin));
}

/**
 * Get delivery time slots for scheduled delivery
 * Returns next 5 available 1-hour slots
 */
export function getAvailableTimeSlots(baseTime = new Date()) {
  const slots = [];
  const start = new Date(baseTime);

  // Round up to next hour
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);

  // Generate 5 slots
  for (let i = 0; i < 5; i++) {
    const slotStart = new Date(start);
    slotStart.setHours(start.getHours() + i);

    const slotEnd = new Date(slotStart);
    slotEnd.setHours(slotStart.getHours() + 1);

    // Only add if within working hours (8am - 10pm)
    if (slotStart.getHours() >= 8 && slotStart.getHours() < 22) {
      slots.push({
        start:     slotStart,
        end:       slotEnd,
        label:     formatTimeSlot(slotStart, slotEnd),
        available: true
      });
    }
  }

  return slots;
}

function formatTimeSlot(start, end) {
  const fmt = (d) => d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  return `${fmt(start)} - ${fmt(end)}`;
}