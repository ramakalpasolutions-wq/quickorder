'use client';

/**
 * Orders Chart Component
 * Line chart showing order volume trends
 */

import { useState } from 'react';
import { motion } from 'framer-motion';

function generateOrderData(period) {
  const labels = {
    today: ['6am','8am','10am','12pm','2pm','4pm','6pm','8pm','10pm'],
    week:  ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
    month: ['W1','W2','W3','W4']
  };

  return labels[period].map((label) => ({
    label,
    orders:    Math.floor(20 + Math.random() * 80),
    cancelled: Math.floor(2  + Math.random() * 10)
  }));
}

export default function OrdersChart({ data, loading = false }) {
  const [period, setPeriod] = useState('week');

  const chartData = data || generateOrderData(period);
  const maxOrders = Math.max(...chartData.map(d => d.orders));

  // Build SVG polyline points
  const chartW = 100;
  const chartH = 60;
  const padL   = 5;
  const padR   = 5;
  const padT   = 5;
  const padB   = 10;

  const points = chartData.map((d, i) => {
    const x = padL + (i / (chartData.length - 1)) * (chartW - padL - padR);
    const y = padT + (1 - d.orders / maxOrders) * (chartH - padT - padB);
    return `${x},${y}`;
  }).join(' ');

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <div className="animate-pulse">
          <div className="h-5 bg-gray-200 rounded w-1/3 mb-4" />
          <div className="h-40 bg-gray-100 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-base font-black text-gray-900">Orders Volume</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Total: {chartData.reduce((s, d) => s + d.orders, 0)} orders
          </p>
        </div>

        <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
          {['today', 'week', 'month'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`
                px-3 py-1.5 text-xs font-bold rounded-lg transition-all
                ${period === p ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-500'}
              `}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Line Chart */}
      <div className="relative">
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          preserveAspectRatio="none"
          className="w-full h-40"
        >
          {/* Grid lines */}
          {[25, 50, 75].map((pct) => (
            <line
              key={pct}
              x1={padL} y1={padT + (pct / 100) * (chartH - padT - padB)}
              x2={chartW - padR} y2={padT + (pct / 100) * (chartH - padT - padB)}
              stroke="#f3f4f6" strokeWidth="0.5" strokeDasharray="2,2"
            />
          ))}

          {/* Fill area under line */}
          <motion.path
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1 }}
            d={`M ${points.split(' ').map((p, i, arr) => {
              if (i === 0) return `${p}`;
              return `L ${p}`;
            }).join(' ')} L ${chartW - padR},${chartH - padB} L ${padL},${chartH - padB} Z`}
            fill="url(#gradient)"
            opacity="0.3"
          />

          {/* Gradient definition */}
          <defs>
            <linearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor="#6366f1" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          {/* Line */}
          <motion.polyline
            points={points}
            fill="none"
            stroke="#6366f1"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.5, ease: 'easeInOut' }}
          />

          {/* Data points */}
          {chartData.map((d, i) => {
            const x = padL + (i / (chartData.length - 1)) * (chartW - padL - padR);
            const y = padT + (1 - d.orders / maxOrders) * (chartH - padT - padB);
            return (
              <circle
                key={i}
                cx={x} cy={y} r="1.5"
                fill="white" stroke="#6366f1" strokeWidth="1"
              />
            );
          })}
        </svg>

        {/* X-axis labels */}
        <div className="flex justify-between mt-1 px-1">
          {chartData.map((d, i) => (
            <span key={i} className="text-xs text-gray-400 font-medium">
              {d.label}
            </span>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 bg-indigo-500 rounded-full" />
          <span className="text-xs text-gray-600 font-medium">Delivered</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 bg-red-300 rounded-full" />
          <span className="text-xs text-gray-600 font-medium">Cancelled</span>
        </div>
      </div>
    </div>
  );
}