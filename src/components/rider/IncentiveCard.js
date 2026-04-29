'use client';

/**
 * Incentive Card Component
 * Shows available incentives and progress for rider
 */

import { motion } from 'framer-motion';
import { formatPrice } from '../../lib/helpers.js';
import ProgressBar from '../ui/ProgressBar.js';

export default function IncentiveCard({ incentive }) {
  const progress = incentive.currentValue || 0;
  const target   = incentive.conditionValue || 10;
  const pct      = Math.min(100, Math.round((progress / target) * 100));
  const remaining = Math.max(0, target - progress);
  const isCompleted = pct >= 100;

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className={`
        rounded-2xl border-2 p-4 transition-all duration-300
        ${isCompleted
          ? 'bg-emerald-50 border-emerald-200'
          : 'bg-white border-gray-200'
        }
      `}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-black text-gray-900 text-sm">{incentive.name}</p>
          {incentive.description && (
            <p className="text-xs text-gray-500 mt-0.5">{incentive.description}</p>
          )}
        </div>
        <div className="text-right flex-shrink-0 ml-3">
          <p className="text-xs text-gray-500">Reward</p>
          <p className="font-black text-emerald-600">{formatPrice(incentive.rewardAmount)}</p>
        </div>
      </div>

      {/* Progress */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-bold">
          <span className="text-gray-600">{progress} / {target}</span>
          <span className={isCompleted ? 'text-emerald-600' : 'text-indigo-600'}>
            {pct}%
          </span>
        </div>
        <ProgressBar
          progress={pct}
          color={isCompleted ? 'emerald' : 'indigo'}
          size="md"
        />
        {!isCompleted && (
          <p className="text-xs text-gray-500">
            {remaining} more to earn {formatPrice(incentive.rewardAmount)}
          </p>
        )}
        {isCompleted && (
          <p className="text-xs font-black text-emerald-600">
            🎉 Completed! Reward will be credited soon.
          </p>
        )}
      </div>
    </motion.div>
  );
}