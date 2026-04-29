'use client';

/**
 * Category Pie Chart Component
 * Shows order distribution by category
 * Built with SVG - no external chart library
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { formatNumber } from '../../lib/helpers.js';

const CATEGORY_DATA = [
  { id: 'food',     label: 'Food',     color: '#f97316', orders: 1247, pct: 45 },
  { id: 'grocery',  label: 'Grocery',  color: '#10b981', orders: 892,  pct: 32 },
  { id: 'pharmacy', label: 'Pharmacy', color: '#3b82f6', orders: 389,  pct: 14 },
  { id: 'courier',  label: 'Courier',  color: '#8b5cf6', orders: 249,  pct: 9  }
];

export default function CategoryPieChart({ data = CATEGORY_DATA, loading = false }) {
  const [hovered, setHovered] = useState(null);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <div className="animate-pulse space-y-4">
          <div className="h-5 bg-gray-200 rounded w-1/2" />
          <div className="w-40 h-40 bg-gray-100 rounded-full mx-auto" />
        </div>
      </div>
    );
  }

  // Build SVG pie segments
  const total = data.reduce((s, d) => s + d.orders, 0);
  let cumulativeAngle = -90; // Start from top

  const segments = data.map((d) => {
    const angle = (d.orders / total) * 360;
    const startAngle = cumulativeAngle;
    cumulativeAngle += angle;

    const r = 70; // radius
    const cx = 80; // center x
    const cy = 80; // center y

    const startRad = (startAngle * Math.PI) / 180;
    const endRad   = ((startAngle + angle) * Math.PI) / 180;

    const x1 = cx + r * Math.cos(startRad);
    const y1 = cy + r * Math.sin(startRad);
    const x2 = cx + r * Math.cos(endRad);
    const y2 = cy + r * Math.sin(endRad);

    const largeArcFlag = angle > 180 ? 1 : 0;

    const pathD = [
      `M ${cx} ${cy}`,
      `L ${x1} ${y1}`,
      `A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
      'Z'
    ].join(' ');

    return { ...d, pathD, startAngle, angle };
  });

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      <h3 className="text-base font-black text-gray-900 mb-5">
        Orders by Category
      </h3>

      <div className="flex items-center gap-6">
        {/* SVG Pie */}
        <div className="flex-shrink-0 relative">
          <svg width="160" height="160" viewBox="0 0 160 160">
            {segments.map((seg, i) => (
              <motion.path
                key={seg.id}
                d={seg.pathD}
                fill={seg.color}
                opacity={hovered === null || hovered === i ? 1 : 0.4}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer transition-opacity duration-200"
                initial={{ scale: 0, originX: '50%', originY: '50%' }}
                animate={{ scale: hovered === i ? 1.05 : 1 }}
                whileHover={{ scale: 1.05 }}
              />
            ))}

            {/* Center hole */}
            <circle cx="80" cy="80" r="42" fill="white" />

            {/* Center text */}
            <text x="80" y="76" textAnchor="middle"
                  fontSize="18" fontWeight="900" fill="#111827">
              {formatNumber(total)}
            </text>
            <text x="80" y="92" textAnchor="middle"
                  fontSize="9" fill="#9ca3af" fontWeight="600">
              TOTAL ORDERS
            </text>
          </svg>
        </div>

        {/* Legend */}
        <div className="flex-1 space-y-3">
          {data.map((d, i) => (
            <motion.div
              key={d.id}
              whileHover={{ x: 3 }}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="flex items-center gap-3 cursor-default"
            >
              <div
                className="w-3 h-3 rounded-full flex-shrink-0 transition-transform duration-200"
                style={{
                  backgroundColor: d.color,
                  transform: hovered === i ? 'scale(1.4)' : 'scale(1)'
                }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-700">{d.label}</span>
                  <span className="text-xs font-black text-gray-900">
                    {d.pct}%
                  </span>
                </div>
                {/* Mini bar */}
                <div className="mt-1 h-1 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${d.pct}%` }}
                    transition={{ duration: 0.8, delay: i * 0.1 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: d.color }}
                  />
                </div>
                <span className="text-xs text-gray-400">{d.orders.toLocaleString()} orders</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}