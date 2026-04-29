'use client';

/**
 * Rider Earnings Page
 */

import { useState, useEffect } from 'react';
import { useRider } from '../../../hooks/useRider.js';
import EarningsCard from '../../../components/rider/EarningsCard.js';
import ScoreCard from '../../../components/rider/ScoreCard.js';
import { formatPrice, formatDateTime } from '../../../lib/helpers.js';

export default function RiderEarningsPage() {
  const { riderData, earnings, fetchEarnings } = useRider();
  const [period, setPeriod] = useState('today');

  useEffect(() => { fetchEarnings(period); }, [period]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black text-gray-900">Earnings</h1>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold"
        >
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
        </select>
      </div>

      <EarningsCard
        earnings={{
          total:     earnings?.summary?.total     || 0,
          deliveries:earnings?.summary?.deliveries|| 0,
          base:      earnings?.summary?.base      || 0,
          distance:  earnings?.summary?.distance  || 0,
          incentive: earnings?.summary?.incentive || 0
        }}
        period={period}
      />

      <ScoreCard score={riderData?.score || 0} />

      {/* Recent earnings */}
      {earnings?.recentEarnings?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="font-black text-gray-900 mb-4">Recent Earnings</h2>
          <div className="space-y-3">
            {earnings.recentEarnings.slice(0,10).map((e,i) => (
              <div key={i} className="flex items-center justify-between py-2
                                      border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-bold capitalize">{e.type.replace('_',' ')}</p>
                  <p className="text-xs text-gray-400">{e.description}</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-emerald-600">{formatPrice(e.amount)}</p>
                  <p className="text-xs text-gray-400">
                    {e.isPaid ? '✅ Paid' : '⏳ Pending'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}