'use client';

/**
 * Revenue Chart Component
 * Bar chart showing daily/weekly/monthly revenue
 * Built with pure CSS/SVG - no chart library needed
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { formatPrice } from '../../lib/helpers.js';

// ─── Mock data generator ──────────────────────────────────────────────────────
function generateDemoData(period) {
  const labels = {
    week:  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    month: ['W1', 'W2', 'W3', 'W4'],
    year:  ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  };

  const base = { week: 15000, month: 80000, year: 300000 };
  const pts  = labels[period].length;

  return labels[period].map((label, i) => ({
    label,
    revenue: Math.floor(base[period] * (0.6 + Math.random() * 0.8)),
    orders:  Math.floor(50 * (0.5 + Math.random()))
  }));
}

export default function RevenueChart({ data, loading = false }) {
  const [period, setPeriod]   = useState('week');
  const [hovered, setHovered] = useState(null);

  const chartData = data || generateDemoData(period);
  const maxValue  = Math.max(...chartData.map(d => d.revenue));

  const periods = [
    { id: 'week',  label: 'Week'  },
    { id: 'month', label: 'Month' },
    { id: 'year',  label: 'Year'  }
  ];

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <div className="animate-pulse space-y-4">
          <div className="h-5 bg-gray-200 rounded w-1/3" />
          <div className="h-48 bg-gray-100 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-black text-gray-900">Revenue</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Total: {formatPrice(chartData.reduce((s, d) => s + d.revenue, 0))}
          </p>
        </div>

        {/* Period toggle */}
        <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
          {periods.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`
                px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-200
                ${period === p.id
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
                }
              `}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Chart ── */}
      <div className="relative">
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 bottom-8 flex flex-col justify-between
                        text-xs text-gray-400 font-medium pr-2">
          {[100, 75, 50, 25, 0].map((pct) => (
            <span key={pct}>
              {formatPrice((maxValue * pct) / 100).replace('₹', '₹')}
            </span>
          ))}
        </div>

        {/* Bars */}
        <div className="ml-14 flex items-end gap-2 h-48 pb-0">
          {chartData.map((item, i) => {
            const heightPct = maxValue > 0 ? (item.revenue / maxValue) * 100 : 0;
            const isHovered = hovered === i;

            return (
              <div
                key={item.label}
                className="flex-1 flex flex-col items-center gap-1 group cursor-pointer"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                {/* Tooltip */}
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute -top-12 left-1/2 -translate-x-1/2 z-10
                               bg-gray-900 text-white text-xs font-bold
                               px-2.5 py-1.5 rounded-xl whitespace-nowrap shadow-xl"
                  >
                    {formatPrice(item.revenue)}
                    <br />
                    <span className="text-gray-400">{item.orders} orders</span>
                  </motion.div>
                )}

                {/* Bar */}
                <div className="w-full flex items-end relative" style={{ height: '160px' }}>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${heightPct}%` }}
                    transition={{ duration: 0.6, delay: i * 0.05, ease: 'easeOut' }}
                    className={`
                      w-full rounded-t-xl transition-all duration-200
                      ${isHovered
                        ? 'bg-gradient-to-t from-indigo-600 to-purple-500'
                        : 'bg-gradient-to-t from-indigo-400 to-indigo-300'
                      }
                    `}
                  />
                </div>

                {/* X label */}
                <span className="text-xs text-gray-500 font-medium mt-1">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Horizontal grid lines */}
        <div className="absolute ml-14 left-0 right-0 top-0 bottom-8 pointer-events-none">
          {[25, 50, 75].map((pct) => (
            <div
              key={pct}
              className="absolute left-0 right-0 border-t border-dashed border-gray-100"
              style={{ bottom: `${pct}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}