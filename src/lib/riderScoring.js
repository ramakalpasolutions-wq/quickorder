/**
 * Rider Scoring - Pure Functions (Client-Safe)
 * NO mongoose imports here — this file is imported by client components
 *
 * Server-only DB functions are in riderScoring.server.js
 */

// ─── Score Event Points ───────────────────────────────────────────────────────
export const SCORE_EVENTS = {
  on_time_delivery:           +5,
  late_delivery:              -5,
  five_star_rating:           +3,
  low_rating:                -10,
  customer_complaint:        -10,
  fraud_detected:            -15,
  cancellation_after_accept:  -8,
  perfect_week:              +10,
  high_acceptance_rate:       +8,
  gps_spoofing:              -20,
  no_movement:                -5,
  route_deviation:            -5
};

// ─── Score Tiers ──────────────────────────────────────────────────────────────
export const SCORE_TIERS = [
  { min: 90, max: 100, tier: 'elite',     label: '🏆 Elite',   color: 'text-yellow-500', bgColor: 'bg-yellow-50',  description: 'Top performer — priority assignments' },
  { min: 75, max: 89,  tier: 'good',      label: '🥈 Good',    color: 'text-blue-500',   bgColor: 'bg-blue-50',    description: 'Reliable rider'                       },
  { min: 60, max: 74,  tier: 'average',   label: '🥉 Average', color: 'text-green-500',  bgColor: 'bg-green-50',   description: 'Meets expectations'                   },
  { min: 40, max: 59,  tier: 'warning',   label: '⚠️ Warning', color: 'text-orange-500', bgColor: 'bg-orange-50',  description: 'Needs improvement'                    },
  { min: 0,  max: 39,  tier: 'suspended', label: '🚫 Risk',    color: 'text-red-500',    bgColor: 'bg-red-50',     description: 'At risk of suspension'                }
];

// ─── Pure helper functions (safe for client components) ───────────────────────

/**
 * Get tier info for a given score
 * Pure function — no DB calls, safe to use anywhere
 */
export function getRiderTier(score) {
  for (const tier of SCORE_TIERS) {
    if (score >= tier.min && score <= tier.max) return tier;
  }
  return SCORE_TIERS[SCORE_TIERS.length - 1];
}

/**
 * Check if a score is below suspension threshold
 * Pure function — no DB calls
 */
export function shouldSuspend(score) {
  const MIN_SCORE = 40;
  return score < MIN_SCORE;
}

/**
 * Get human-readable label for a score event
 * Pure function — no DB calls
 */
export function getEventLabel(event) {
  const labels = {
    on_time_delivery:           'On Time Delivery',
    late_delivery:              'Late Delivery',
    five_star_rating:           '5-Star Rating',
    low_rating:                 'Low Rating',
    customer_complaint:         'Customer Complaint',
    fraud_detected:             'Fraud Detected',
    cancellation_after_accept:  'Cancelled After Accept',
    perfect_week:               'Perfect Week Bonus',
    high_acceptance_rate:       'High Acceptance Rate',
    gps_spoofing:               'GPS Spoofing Detected',
    no_movement:                'No Movement Detected',
    route_deviation:            'Route Deviation'
  };
  return labels[event] || event?.replace(/_/g, ' ') || 'Score Updated';
}

/**
 * Detect fraud from location history — pure, no DB
 * Used in fraud detection logic (server side calls this)
 */
export function detectFraud(locationHistory, expectedRoute = null) {
  if (!locationHistory || locationHistory.length < 2) return null;

  // Check 1: No movement
  const noMove = detectNoMovement(locationHistory);
  if (noMove) return noMove;

  // Check 2: GPS spoofing
  const spoof = detectGPSSpoofing(locationHistory);
  if (spoof) return spoof;

  // Check 3: Route deviation
  if (expectedRoute) {
    const deviation = detectRouteDeviation(locationHistory, expectedRoute);
    if (deviation) return deviation;
  }

  return null;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function detectNoMovement(history) {
  const NO_MOVE_MS  = 5 * 60 * 1000; // 5 minutes
  const MIN_MOVE_M  = 50;             // 50 meters

  const oldest = history[0];
  const latest = history[history.length - 1];
  const timeDiff = new Date(latest.timestamp) - new Date(oldest.timestamp);

  if (timeDiff < NO_MOVE_MS) return null;

  const dist = distanceMeters(oldest.lat, oldest.lng, latest.lat, latest.lng);
  if (dist < MIN_MOVE_M) {
    return {
      type:        'no_movement',
      severity:    'medium',
      description: `No movement for ${Math.round(timeDiff / 60000)} minutes`
    };
  }
  return null;
}

function detectGPSSpoofing(history) {
  const MAX_SPEED_KMH = 200;

  for (let i = 1; i < history.length; i++) {
    const prev = history[i - 1];
    const curr = history[i];
    const hrs  = (new Date(curr.timestamp) - new Date(prev.timestamp)) / 3600000;
    if (hrs <= 0) continue;

    const km    = distanceMeters(prev.lat, prev.lng, curr.lat, curr.lng) / 1000;
    const speed = km / hrs;

    if (speed > MAX_SPEED_KMH) {
      return {
        type:        'gps_spoofing',
        severity:    'high',
        description: `Impossible speed: ${Math.round(speed)} km/h`
      };
    }
  }
  return null;
}

function detectRouteDeviation(history, route) {
  const THRESHOLD = 1.3;
  const expected  = distanceMeters(route.startLat, route.startLng, route.endLat, route.endLng);
  if (expected < 500) return null;

  let actual = 0;
  for (let i = 1; i < history.length; i++) {
    actual += distanceMeters(history[i-1].lat, history[i-1].lng, history[i].lat, history[i].lng);
  }

  if (actual > expected * THRESHOLD * 3) {
    return {
      type:        'route_deviation',
      severity:    'medium',
      description: `Route deviation: ${Math.round(actual)}m vs expected ${Math.round(expected)}m`
    };
  }
  return null;
}

function distanceMeters(lat1, lng1, lat2, lng2) {
  const R    = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}