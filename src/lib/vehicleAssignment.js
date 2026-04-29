/**
 * Vehicle Assignment Algorithm
 * IMPORTANT: This file is imported by client components (CartContext)
 * so it must NEVER import mongoose, ioredis, or any Node.js server modules.
 * All database operations are in separate server-only functions below,
 * exported with 'server-only' guards via dynamic import in API routes.
 */

// ─── Vehicle Tier Order ───────────────────────────────────────────────────────
export const VEHICLE_TIERS = [
  'bicycle',
  'scooty',
  'bike',
  'three_wheeler',
  'four_wheeler'
];

// ─── Vehicle Capacity Limits ──────────────────────────────────────────────────
export const VEHICLE_LIMITS = {
  bicycle: {
    maxWeightKg:  10,
    maxVolumeCm3: 30000,
    maxDistanceKm:5,
    avgSpeedKmh:  12,
    label:        '🚲 Bicycle',
    description:  'Eco-friendly, best for small orders'
  },
  scooty: {
    maxWeightKg:  20,
    maxVolumeCm3: 60000,
    maxDistanceKm:10,
    avgSpeedKmh:  25,
    label:        '🛵 Scooty',
    description:  'Perfect for most grocery and food orders'
  },
  bike: {
    maxWeightKg:  30,
    maxVolumeCm3: 80000,
    maxDistanceKm:15,
    avgSpeedKmh:  30,
    label:        '🏍️ Bike',
    description:  'Good for heavier orders'
  },
  three_wheeler: {
    maxWeightKg:  150,
    maxVolumeCm3: 500000,
    maxDistanceKm:20,
    avgSpeedKmh:  20,
    label:        '🛺 Auto',
    description:  'Large capacity for bulk orders'
  },
  four_wheeler: {
    maxWeightKg:  500,
    maxVolumeCm3: 2000000,
    maxDistanceKm:50,
    avgSpeedKmh:  35,
    label:        '🚗 Car',
    description:  'Maximum capacity, fragile items'
  }
};

// ─── Pure calculation functions (safe for client components) ──────────────────

/**
 * Assign vehicle type based on order weight and volume
 * Pure function — no DB calls, safe to use in CartContext
 */
export function assignVehicle(totalWeightKg, totalVolumeCm3, hasFragile = false) {
  // Fragile items always need a car
  if (hasFragile) return 'four_wheeler';

  // Determine by weight
  let byWeight;
  if      (totalWeightKg <= VEHICLE_LIMITS.bicycle.maxWeightKg)       byWeight = 'bicycle';
  else if (totalWeightKg <= VEHICLE_LIMITS.scooty.maxWeightKg)        byWeight = 'scooty';
  else if (totalWeightKg <= VEHICLE_LIMITS.bike.maxWeightKg)          byWeight = 'bike';
  else if (totalWeightKg <= VEHICLE_LIMITS.three_wheeler.maxWeightKg) byWeight = 'three_wheeler';
  else                                                                  byWeight = 'four_wheeler';

  // Determine by volume
  let byVolume;
  if      (totalVolumeCm3 <= VEHICLE_LIMITS.bicycle.maxVolumeCm3)       byVolume = 'bicycle';
  else if (totalVolumeCm3 <= VEHICLE_LIMITS.scooty.maxVolumeCm3)        byVolume = 'scooty';
  else if (totalVolumeCm3 <= VEHICLE_LIMITS.bike.maxVolumeCm3)          byVolume = 'bike';
  else if (totalVolumeCm3 <= VEHICLE_LIMITS.three_wheeler.maxVolumeCm3) byVolume = 'three_wheeler';
  else                                                                    byVolume = 'four_wheeler';

  // Take the higher tier
  const wi = VEHICLE_TIERS.indexOf(byWeight);
  const vi = VEHICLE_TIERS.indexOf(byVolume);
  return VEHICLE_TIERS[Math.max(wi, vi)];
}

/**
 * Calculate total weight of cart items
 * Pure function — safe for client components
 */
export function calculateOrderWeight(items) {
  return items.reduce((sum, item) => {
    return sum + ((item.weightKg || 0.5) * (item.qty || 1));
  }, 0);
}

/**
 * Calculate total volume of cart items
 * Pure function — safe for client components
 */
export function calculateOrderVolume(items) {
  return items.reduce((sum, item) => {
    const dims   = item.dimensions || { lengthCm: 10, widthCm: 10, heightCm: 10 };
    const volume = (dims.lengthCm || 10) * (dims.widthCm || 10) * (dims.heightCm || 10);
    return sum + (volume * (item.qty || 1));
  }, 0);
}

/**
 * Haversine distance between two coordinates
 * Pure function — safe for client components
 * Returns distance in km
 */
export function calculateHaversineDistance(lat1, lng1, lat2, lng2) {
  const R    = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Get vehicle display info
 * Pure function — safe for client components
 */
export function getVehicleInfo(vehicleType) {
  return VEHICLE_LIMITS[vehicleType] || VEHICLE_LIMITS.scooty;
}

/**
 * Check if a vehicle can handle given weight/volume
 * Pure function — safe for client components
 */
export function vehicleCanHandle(vehicleType, weightKg, volumeCm3) {
  const limits = VEHICLE_LIMITS[vehicleType];
  if (!limits) return false;
  return weightKg <= limits.maxWeightKg && volumeCm3 <= limits.maxVolumeCm3;
}

/**
 * Score a rider for selection (proximity + performance)
 * Pure function — safe for client components
 */
export function calculateRiderSelectionScore(rider, storeCoords) {
  let proximityScore = 50;

  if (rider.currentLocation?.coordinates) {
    const [riderLng, riderLat] = rider.currentLocation.coordinates;
    const [storeLng, storeLat] = storeCoords;
    const distKm = calculateHaversineDistance(riderLat, riderLng, storeLat, storeLng);
    proximityScore = Math.max(0, 100 - distKm * 10);
  }

  return (
    (rider.score         || 50) * 0.4 +
    proximityScore               * 0.4 +
    (rider.acceptanceRate|| 50) * 0.2
  );
}

// ─── SERVER-ONLY functions ────────────────────────────────────────────────────
// These functions use mongoose and must ONLY be called from:
//   - API routes (src/app/api/*)
//   - Server components
//   - Server actions
// They are NOT exported from this file to prevent accidental client imports.
// Import them via: import { findAvailableRider } from './vehicleAssignment.server.js'