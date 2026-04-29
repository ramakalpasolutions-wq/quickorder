'use client';

/**
 * Rider Earnings Card Component
 * Shows earnings summary for today/week/month
 */

import { motion } from 'framer-motion';
import { formatPrice } from '../../lib/helpers.js';

export default function EarningsCard({ earnings, period = 'today' }) {
  const periodData = {
    today: { label: 'Today',        emoji: '📅' },
    week:  { label: 'This Week',    emoji: '📆' },
    month: { label: 'This Month',   emoji: '🗓️' }
  };

  const info = periodData[period] || periodData.today;

  return (
    <div className="bg-gradient-to-br from-emerald-500 to-teal-600
                    rounded-3xl p-6 text-white shadow-xl shadow-emerald-200">
      <div className="flex items-start justify-between mb-6">
        <div>
          <p className="text-emerald-100 text-sm font-bold">
            {info.emoji} {info.label}
          </p>
          <p className="text-4xl font-black mt-1">
            {formatPrice(earnings?.total || 0)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-emerald-100 text-xs font-bold">Deliveries</p>
          <p className="text-2xl font-black">{earnings?.deliveries || 0}</p>
        </div>
      </div>

      {/* Breakdown */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Base',      value: earnings?.base      || 0 },
          { label: 'Distance',  value: earnings?.distance  || 0 },
          { label: 'Incentive', value: earnings?.incentive || 0 }
        ].map((item) => (
          <div key={item.label} className="bg-white/10 rounded-2xl p-3 text-center">
            <p className="text-white font-black">{formatPrice(item.value)}</p>
            <p className="text-emerald-200 text-xs font-medium">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}