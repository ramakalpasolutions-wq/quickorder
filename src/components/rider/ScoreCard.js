'use client';

/**
 * Rider Score Card Component
 * Shows current score with tier and recent events
 */

import { motion } from 'framer-motion';
import { getRiderTier } from '../../lib/riderScoring.js';
import ProgressBar from '../ui/ProgressBar.js';

export default function ScoreCard({ score = 0, scoreHistory = [] }) {
  const tier = getRiderTier(score);

  const recentEvents = scoreHistory.slice(0, 3);

  const eventColors = {
    on_time_delivery:   'text-emerald-600 bg-emerald-50',
    five_star_rating:   'text-amber-600 bg-amber-50',
    late_delivery:      'text-red-600 bg-red-50',
    low_rating:         'text-red-600 bg-red-50',
    fraud_detected:     'text-red-700 bg-red-100'
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-black text-gray-900">Performance Score</h3>
        <span className="text-xs font-bold px-3 py-1 bg-gray-100 text-gray-700 rounded-full">
          {tier.label}
        </span>
      </div>

      {/* Score display */}
      <div className="flex items-end gap-3 mb-4">
        <motion.p
          key={score}
          initial={{ scale: 1.2 }}
          animate={{ scale: 1 }}
          className="text-5xl font-black text-indigo-600"
        >
          {score}
        </motion.p>
        <p className="text-gray-400 font-bold text-lg mb-1">/100</p>
      </div>

      {/* Progress bar */}
      <ProgressBar
        progress={score}
        color={score >= 75 ? 'indigo' : score >= 50 ? 'amber' : 'rose'}
        size="lg"
        className="mb-5"
      />

      {/* Tier description */}
      <p className="text-xs text-gray-500 mb-4">{tier.description}</p>

      {/* Recent events */}
      {recentEvents.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-black text-gray-600 uppercase tracking-wider">
            Recent Events
          </p>
          {recentEvents.map((event, i) => (
            <div key={i} className="flex items-center justify-between">
              <span className={`text-xs font-bold px-2 py-1 rounded-full
                              ${eventColors[event.event] || 'text-gray-600 bg-gray-50'}`}>
                {event.event?.replace(/_/g, ' ')}
              </span>
              <span className={`text-xs font-black ${
                event.points > 0 ? 'text-emerald-600' : 'text-red-600'
              }`}>
                {event.points > 0 ? '+' : ''}{event.points}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}