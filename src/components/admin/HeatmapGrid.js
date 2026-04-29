'use client';

/**
 * Heatmap Grid Component
 * Shows order density by hour and day of week
 */

import { motion } from 'framer-motion';

const DAYS  = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = ['6am','8am','10am','12pm','2pm','4pm','6pm','8pm','10pm'];

// Generate demo heatmap data
function generateHeatmapData() {
  return DAYS.map(day => ({
    day,
    hours: HOURS.map(hour => ({
      hour,
      // Peak during meal times and weekends
      value: Math.floor(
        Math.random() * 80 +
        (hour.includes('12') || hour.includes('1pm') || hour.includes('7pm') ? 40 : 0) +
        (day === 'Sat' || day === 'Sun' ? 30 : 0)
      )
    }))
  }));
}

function getIntensityColor(value, max) {
  const pct = value / max;
  if (pct < 0.2) return 'bg-indigo-50';
  if (pct < 0.4) return 'bg-indigo-100';
  if (pct < 0.6) return 'bg-indigo-200';
  if (pct < 0.8) return 'bg-indigo-400';
  return 'bg-indigo-600';
}

function getTextColor(value, max) {
  return (value / max) > 0.6 ? 'text-white' : 'text-indigo-900';
}

export default function HeatmapGrid({ data, loading = false }) {
  const heatmapData = data || generateHeatmapData();
  const allValues   = heatmapData.flatMap(d => d.hours.map(h => h.value));
  const maxValue    = Math.max(...allValues);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <div className="animate-pulse h-48 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-base font-black text-gray-900">Order Heatmap</h3>
        <p className="text-xs text-gray-500">Orders by hour & day</p>
      </div>

      {/* ── Grid ── */}
      <div className="overflow-x-auto">
        <div className="min-w-max">
          {/* Hour labels */}
          <div className="flex items-center mb-2 ml-12 gap-1">
            {HOURS.map((h) => (
              <div key={h} className="w-12 text-center text-xs text-gray-400 font-medium">
                {h}
              </div>
            ))}
          </div>

          {/* Rows */}
          {heatmapData.map((row) => (
            <div key={row.day} className="flex items-center gap-1 mb-1">
              {/* Day label */}
              <div className="w-10 text-xs font-bold text-gray-600 text-right pr-2 flex-shrink-0">
                {row.day}
              </div>

              {/* Cells */}
              {row.hours.map((cell) => (
                <motion.div
                  key={cell.hour}
                  whileHover={{ scale: 1.2, zIndex: 10 }}
                  title={`${row.day} ${cell.hour}: ${cell.value} orders`}
                  className={`
                    w-12 h-8 rounded-lg flex items-center justify-center
                    text-xs font-black cursor-default
                    transition-all duration-200 flex-shrink-0
                    ${getIntensityColor(cell.value, maxValue)}
                    ${getTextColor(cell.value, maxValue)}
                  `}
                >
                  {cell.value > 0 ? cell.value : ''}
                </motion.div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
        <span className="text-xs text-gray-500">Low</span>
        {['bg-indigo-50','bg-indigo-100','bg-indigo-200','bg-indigo-400','bg-indigo-600'].map((c) => (
          <div key={c} className={`w-6 h-4 rounded ${c}`} />
        ))}
        <span className="text-xs text-gray-500">High</span>
      </div>
    </div>
  );
}