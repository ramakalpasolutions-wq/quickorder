'use client';

/**
 * Admin Stats Card Component
 * Displays key metrics with trend indicators and animations
 */

import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatPrice, formatNumber } from '../../lib/helpers.js';

export default function StatsCard({
  title,
  value,
  prefix      = '',
  suffix      = '',
  trend,        // { value: number, isPositive: boolean, label: string }
  icon,
  color       = 'indigo',
  format      = 'number', // 'number' | 'currency' | 'percent' | 'raw'
  loading     = false,
  className   = '',
  onClick
}) {
  // ── Color map ─────────────────────────────────────────────────────────────
  const colorMap = {
    indigo:  { bg: 'bg-indigo-50',  text: 'text-indigo-600',  icon: 'bg-indigo-100',  ring: 'ring-indigo-200'  },
    purple:  { bg: 'bg-purple-50',  text: 'text-purple-600',  icon: 'bg-purple-100',  ring: 'ring-purple-200'  },
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', icon: 'bg-emerald-100', ring: 'ring-emerald-200' },
    amber:   { bg: 'bg-amber-50',   text: 'text-amber-600',   icon: 'bg-amber-100',   ring: 'ring-amber-200'   },
    red:     { bg: 'bg-red-50',     text: 'text-red-600',     icon: 'bg-red-100',     ring: 'ring-red-200'     },
    blue:    { bg: 'bg-blue-50',    text: 'text-blue-600',    icon: 'bg-blue-100',    ring: 'ring-blue-200'    },
    cyan:    { bg: 'bg-cyan-50',    text: 'text-cyan-600',    icon: 'bg-cyan-100',    ring: 'ring-cyan-200'    }
  };

  const c = colorMap[color] || colorMap.indigo;

  // ── Format value ──────────────────────────────────────────────────────────
  const formatValue = (val) => {
    if (val === null || val === undefined) return '—';
    switch (format) {
      case 'currency': return formatPrice(val);
      case 'percent':  return `${val}%`;
      case 'compact':  return formatNumber(val);
      case 'raw':      return val;
      default:         return typeof val === 'number' ? val.toLocaleString('en-IN') : val;
    }
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-2xl border border-gray-100 p-5 shadow-sm ${className}`}>
        <div className="animate-pulse space-y-4">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 bg-gray-200 rounded-xl" />
            <div className="w-16 h-5 bg-gray-200 rounded-full" />
          </div>
          <div className="w-1/2 h-4 bg-gray-200 rounded" />
          <div className="w-3/4 h-8 bg-gray-200 rounded" />
          <div className="w-2/3 h-3 bg-gray-100 rounded" />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      whileHover={onClick ? { y: -3, boxShadow: '0 12px 40px rgba(0,0,0,0.1)' } : { y: -1 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className={`
        bg-white rounded-2xl border border-gray-100 p-5 shadow-sm
        transition-all duration-300
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      {/* ── Top row: icon + trend ── */}
      <div className="flex items-start justify-between mb-4">
        {icon && (
          <div className={`
            w-11 h-11 ${c.icon} ${c.text}
            rounded-xl flex items-center justify-center
            flex-shrink-0
          `}>
            {icon}
          </div>
        )}

        {/* Trend indicator */}
        {trend !== undefined && trend !== null && (
          <div className={`
            flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black
            ${trend.isPositive === true  ? 'bg-emerald-100 text-emerald-700' :
              trend.isPositive === false ? 'bg-red-100 text-red-700'         :
                                          'bg-gray-100 text-gray-600'        }
          `}>
            {trend.isPositive === true  ? <TrendingUp  size={12} /> :
             trend.isPositive === false ? <TrendingDown size={12} /> :
                                         <Minus size={12} />         }
            {Math.abs(trend.value)}%
          </div>
        )}
      </div>

      {/* ── Title ── */}
      <p className="text-sm font-semibold text-gray-500 mb-1.5">{title}</p>

      {/* ── Value ── */}
      <div className="flex items-baseline gap-1">
        {prefix && <span className="text-base font-bold text-gray-500">{prefix}</span>}
        <motion.p
          key={String(value)}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className={`text-2xl font-black ${c.text}`}
        >
          {formatValue(value)}
        </motion.p>
        {suffix && <span className="text-base font-bold text-gray-500">{suffix}</span>}
      </div>

      {/* ── Trend label ── */}
      {trend?.label && (
        <p className="text-xs text-gray-400 mt-1.5">{trend.label}</p>
      )}
    </motion.div>
  );
}