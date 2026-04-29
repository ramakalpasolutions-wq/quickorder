'use client';

/**
 * Store Earnings Chart Component
 * Simple weekly earnings visualization for store owners
 */

import { motion } from 'framer-motion';
import { formatPrice } from '../../lib/helpers.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function EarningsChart({ data, loading = false }) {
  const chartData = data || DAYS.map((day) => ({
    day,
    gross: Math.floor(5000 + Math.random() * 15000),
    net:   Math.floor(3000 + Math.random() * 10000)
  }));

  const maxGross = Math.max(...chartData.map(d => d.gross));

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <div className="animate-pulse h-48 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  const totalGross = chartData.reduce((s, d) => s + d.gross, 0);
  const totalNet   = chartData.reduce((s, d) => s + d.net,   0);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-base font-black text-gray-900">Weekly Earnings</h3>
          <p className="text-xs text-gray-500">
            Gross: {formatPrice(totalGross)} · Net: {formatPrice(totalNet)}
          </p>
        </div>
      </div>

      {/* Bars */}
      <div className="flex items-end gap-2 h-40">
        {chartData.map((item, i) => {
          const grossH = (item.gross / maxGross) * 100;
          const netH   = (item.net   / maxGross) * 100;

          return (
            <div key={item.day} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex items-end gap-0.5 justify-center"
                   style={{ height: '130px' }}>
                {/* Gross bar */}
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${grossH}%` }}
                  transition={{ duration: 0.6, delay: i * 0.05 }}
                  className="flex-1 bg-indigo-200 rounded-t-lg"
                />
                {/* Net bar */}
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${netH}%` }}
                  transition={{ duration: 0.6, delay: i * 0.05 + 0.1 }}
                  className="flex-1 bg-indigo-500 rounded-t-lg"
                />
              </div>
              <span className="text-xs text-gray-500 font-medium">{item.day}</span>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 bg-indigo-200 rounded" />
          <span className="text-xs text-gray-600">Gross</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 bg-indigo-500 rounded" />
          <span className="text-xs text-gray-600">Net (after commission)</span>
        </div>
      </div>
    </div>
  );
}