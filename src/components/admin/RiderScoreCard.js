'use client';

/**
 * Rider Score Card Component
 * Shows rider performance score with tier indicator
 */

import { motion } from 'framer-motion';
import { getRiderTier } from '../../lib/riderScoring.js';
import ProgressBar from '../ui/ProgressBar.js';
import Avatar from '../ui/Avatar.js';

export default function RiderScoreCard({ rider, compact = false }) {
  const tier = getRiderTier(rider.score || 0);

  const scoreColor =
    rider.score >= 90 ? 'text-yellow-600' :
    rider.score >= 75 ? 'text-blue-600'   :
    rider.score >= 60 ? 'text-green-600'  :
    rider.score >= 40 ? 'text-orange-600' :
                        'text-red-600';

  const barColor =
    rider.score >= 90 ? 'emerald' :
    rider.score >= 75 ? 'indigo'  :
    rider.score >= 60 ? 'indigo'  :
    rider.score >= 40 ? 'amber'   :
                        'rose';

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <Avatar name={rider.userId?.name || 'Rider'} size="sm" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-black text-gray-900 truncate">
            {rider.userId?.name || 'Rider'}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            <ProgressBar progress={rider.score} color={barColor} size="sm" className="flex-1" />
            <span className={`text-xs font-black ${scoreColor}`}>{rider.score}</span>
          </div>
        </div>
        <span className="text-xs font-bold text-gray-500 flex-shrink-0">
          {tier.label}
        </span>
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm"
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-4">
        <Avatar
          name={rider.userId?.name || 'Rider'}
          size="md"
          status={rider.isOnline ? 'online' : 'offline'}
        />
        <div className="flex-1 min-w-0">
          <p className="font-black text-gray-900 truncate">
            {rider.userId?.name || 'Rider'}
          </p>
          <p className="text-xs text-gray-500 capitalize">
            {rider.vehicleType?.replace('_', ' ')} · {rider.vehicleNumber || 'No plate'}
          </p>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full mt-1 inline-block
                          bg-gray-100 text-gray-600">
            {tier.label}
          </span>
        </div>
        <div className={`text-2xl font-black ${scoreColor}`}>
          {rider.score}
        </div>
      </div>

      {/* Score bar */}
      <ProgressBar
        progress={rider.score}
        color={barColor}
        size="md"
        showLabel={false}
        className="mb-4"
      />

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'Deliveries',   value: rider.totalDeliveries || 0  },
          { label: 'Acceptance',   value: `${rider.acceptanceRate || 0}%` },
          { label: 'On Time',      value: `${rider.onTimeRate || 0}%`     },
        ].map((stat) => (
          <div key={stat.label} className="text-center p-2 bg-gray-50 rounded-xl">
            <p className="text-sm font-black text-gray-900">{stat.value}</p>
            <p className="text-xs text-gray-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Fraud flags warning */}
      {rider.fraudFlags > 0 && (
        <div className="mt-3 flex items-center gap-2 p-2.5 bg-red-50
                        border border-red-200 rounded-xl">
          <span className="text-base">⚠️</span>
          <p className="text-xs font-bold text-red-700">
            {rider.fraudFlags} fraud flag{rider.fraudFlags > 1 ? 's' : ''} detected
          </p>
        </div>
      )}
    </motion.div>
  );
}