/**
 * Vehicle Assignment - Server-Only Database Functions
 * ONLY import this in API routes (src/app/api/**)
 * NEVER import in client components or pages
 *
 * Pure functions are in vehicleAssignment.js
 */

// ── NO 'server-only' import ──

import connectDB from './db/mongoose.js';
import { getRedis } from './db/redis.js';
import { VEHICLE_TIERS, calculateRiderSelectionScore } from './vehicleAssignment.js';

/**
 * Find nearest available rider for a vehicle type
 */
export async function findAvailableRider(vehicleType, storeCoords, radiusKm = 3) {
  try {
    await connectDB();

    const { default: Rider } = await import('./db/models/Rider.js');

    const riders = await Rider.find({
      vehicleType,
      isOnline:    true,
      isAvailable: true,
      isSuspended: false,
      score:       { $gte: 40 },
      currentLocation: {
        $geoWithin: {
          $centerSphere: [
            storeCoords,
            radiusKm / 6378.1
          ]
        }
      }
    })
    .populate('userId', 'name phone')
    .limit(10)
    .lean();

    if (riders.length === 0) return null;
    if (riders.length === 1) return riders[0];

    const scored = riders.map(r => ({
      ...r,
      compositeScore: calculateRiderSelectionScore(r, storeCoords)
    }));

    scored.sort((a, b) => b.compositeScore - a.compositeScore);
    return scored[0];

  } catch (error) {
    console.error('findAvailableRider error:', error.message);
    return null;
  }
}

/**
 * Assign rider with vehicle tier fallback
 */
export async function assignWithFallback(vehicleType, storeCoords) {
  const startIndex = VEHICLE_TIERS.indexOf(vehicleType);
  if (startIndex === -1) return null;

  for (let i = startIndex; i < VEHICLE_TIERS.length; i++) {
    const tier  = VEHICLE_TIERS[i];
    const rider = await findAvailableRider(tier, storeCoords);

    if (rider) {
      return {
        rider,
        vehicleType: tier,
        wasUpgraded: tier !== vehicleType
      };
    }
  }

  return null;
}

/**
 * Mark rider as busy when assigned to an order
 */
export async function markRiderBusy(riderId) {
  try {
    await connectDB();
    const { default: Rider } = await import('./db/models/Rider.js');
    await Rider.findByIdAndUpdate(riderId, { isAvailable: false });

    const redis = await getRedis();
    if (redis) await redis.srem('rider:available', riderId.toString());

  } catch (error) {
    console.error('markRiderBusy error:', error.message);
  }
}

/**
 * Mark rider as available after delivery completes
 */
export async function markRiderAvailable(riderId) {
  try {
    await connectDB();
    const { default: Rider } = await import('./db/models/Rider.js');
    await Rider.findByIdAndUpdate(riderId, { isAvailable: true });

    const redis = await getRedis();
    if (redis) await redis.sadd('rider:available', riderId.toString());

  } catch (error) {
    console.error('markRiderAvailable error:', error.message);
  }
}