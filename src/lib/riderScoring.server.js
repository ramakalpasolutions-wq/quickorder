/**
 * Rider Scoring - Server-Only Database Functions
 * ONLY import this in API routes (src/app/api/**)
 * NEVER import in client components or pages
 *
 * Pure functions (getRiderTier, etc.) are in riderScoring.js
 */

// ── NO 'server-only' import — it breaks App Router API routes ──
// ── NO mongoose direct import — use dynamic imports inside functions ──

import connectDB from './db/mongoose.js';
import { SCORE_EVENTS, shouldSuspend, getEventLabel } from './riderScoring.js';

/**
 * Update rider score for a specific event
 * Clamps between 0–100, creates history record, auto-suspends if needed
 * Call only from API routes
 */
export async function updateRiderScore(riderId, event, orderId = null, reason = null) {
  try {
    await connectDB();

    const { default: Rider }             = await import('./db/models/Rider.js');
    const { default: RiderScoreHistory } = await import('./db/models/RiderScoreHistory.js');

    const rider = await Rider.findById(riderId).select('score isSuspended').lean();
    if (!rider) throw new Error(`Rider ${riderId} not found`);

    const pointsChanged = SCORE_EVENTS[event];
    if (pointsChanged === undefined) throw new Error(`Unknown score event: ${event}`);

    const scoreBefore = rider.score;
    const scoreAfter  = Math.min(100, Math.max(0, scoreBefore + pointsChanged));
    const willSuspend = shouldSuspend(scoreAfter) && !rider.isSuspended;

    const updateData = { score: scoreAfter };
    if (willSuspend) {
      updateData.isSuspended = true;
      updateData.isOnline    = false;
      updateData.isAvailable = false;
    }

    await Rider.findByIdAndUpdate(riderId, updateData);

    await RiderScoreHistory.create({
      riderId,
      event,
      points:      pointsChanged,
      reason:      reason || getEventLabel(event),
      scoreBefore,
      scoreAfter,
      orderId:     orderId || undefined
    });

    if (willSuspend) {
      console.log(`🚫 Rider ${riderId} auto-suspended. Score: ${scoreAfter}`);
    }

    const { getRiderTier } = await import('./riderScoring.js');

    return {
      newScore:     scoreAfter,
      scoreBefore,
      pointsChanged,
      tier:         getRiderTier(scoreAfter),
      wasSuspended: willSuspend,
      event
    };

  } catch (error) {
    console.error('updateRiderScore error:', error.message);
    throw error;
  }
}

/**
 * Bulk score updates for multiple riders
 */
export async function bulkUpdateRiderScores(updates) {
  const results = await Promise.allSettled(
    updates.map(({ riderId, event, orderId, reason }) =>
      updateRiderScore(riderId, event, orderId, reason)
    )
  );

  return results.map((result, i) => ({
    riderId: updates[i].riderId,
    success: result.status === 'fulfilled',
    result:  result.value  || null,
    error:   result.reason?.message || null
  }));
}

/**
 * Get rider performance summary with DB data
 * Call only from API routes
 */
export async function getRiderPerformanceSummary(riderId, days = 30) {
  try {
    await connectDB();

    const { default: RiderScoreHistory } = await import('./db/models/RiderScoreHistory.js');
    const { default: Order }             = await import('./db/models/Order.js');
    const { default: Rider }             = await import('./db/models/Rider.js');
    const { getRiderTier }               = await import('./riderScoring.js');

    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [rider, scoreHistory, deliveries] = await Promise.all([
      Rider.findById(riderId).lean(),
      RiderScoreHistory.find({ riderId, createdAt: { $gte: since } }).lean(),
      Order.countDocuments({ riderId, status: 'delivered', createdAt: { $gte: since } })
    ]);

    if (!rider) return null;

    const gained = scoreHistory.filter(h => h.points > 0).reduce((s, h) => s + h.points, 0);
    const lost   = scoreHistory.filter(h => h.points < 0).reduce((s, h) => s + Math.abs(h.points), 0);

    return {
      currentScore: rider.score,
      tier:         getRiderTier(rider.score),
      deliveries,
      scoreHistory: {
        totalGained: gained,
        totalLost:   lost,
        netChange:   gained - lost,
        eventCount:  scoreHistory.length
      },
      acceptanceRate: rider.acceptanceRate,
      onTimeRate:     rider.onTimeRate,
      avgRating:      rider.avgRating,
      fraudFlags:     rider.fraudFlags
    };

  } catch (error) {
    console.error('getRiderPerformanceSummary error:', error.message);
    return null;
  }
}

/**
 * Check if rider qualifies for weekly bonus
 * Call only from API routes
 */
export async function checkWeeklyBonus(riderId) {
  try {
    await connectDB();

    const { default: Rider } = await import('./db/models/Rider.js');
    const { default: Order } = await import('./db/models/Order.js');

    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const rider      = await Rider.findById(riderId).lean();
    if (!rider) return false;

    const weeklyDeliveries = await Order.countDocuments({
      riderId,
      status:    'delivered',
      createdAt: { $gte: oneWeekAgo }
    });

    return (
      weeklyDeliveries    >= 10 &&
      rider.acceptanceRate >= 90 &&
      rider.onTimeRate     >= 85
    );

  } catch (error) {
    console.error('checkWeeklyBonus error:', error.message);
    return false;
  }
}