'use client';

/**
 * Card Component
 * Reusable card container with hover effects and variants
 */

import { motion } from 'framer-motion';

// ─── Base Card ────────────────────────────────────────────────────────────────
export default function Card({
  children,
  className  = '',
  hover      = false,   // Enable hover lift effect
  onClick,
  padding    = true,    // Apply default padding
  shadow     = 'md',    // 'sm' | 'md' | 'lg' | 'none'
  border     = true,    // Show border
  rounded    = 'xl',    // Tailwind rounded size
  glass      = false,   // Glassmorphism effect
  gradient   = false,   // Gradient background
  ...props
}) {
  const shadowMap = {
    none: '',
    sm:   'shadow-sm',
    md:   'shadow-md',
    lg:   'shadow-lg shadow-gray-100',
    xl:   'shadow-xl shadow-gray-200'
  };

  const roundedMap = {
    lg:   'rounded-lg',
    xl:   'rounded-xl',
    '2xl':'rounded-2xl',
    '3xl':'rounded-3xl',
    full: 'rounded-full'
  };

  const baseClasses = `
    ${padding    ? 'p-5'          : ''}
    ${border     ? 'border border-gray-100' : ''}
    ${shadowMap[shadow]   || 'shadow-md'}
    ${roundedMap[rounded] || 'rounded-xl'}
    ${glass    ? 'bg-white/80 backdrop-blur-sm' : 'bg-white'}
    ${gradient ? 'bg-gradient-to-br from-white to-gray-50' : ''}
    ${hover || onClick ? 'cursor-pointer' : ''}
    transition-all duration-300
    ${className}
  `;

  if (hover || onClick) {
    return (
      <motion.div
        whileHover={{ y: -2, scale: 1.01, boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}
        whileTap={{ scale: 0.99 }}
        transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        onClick={onClick}
        className={baseClasses}
        {...props}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={baseClasses} {...props}>
      {children}
    </div>
  );
}

// ─── Stats Card ───────────────────────────────────────────────────────────────
export function StatsCard({
  title,
  value,
  subtitle,
  icon,
  trend,        // { value: number, isPositive: boolean }
  color = 'indigo',
  loading = false
}) {
  const colorMap = {
    indigo:  { bg: 'bg-indigo-50',  text: 'text-indigo-600',  icon: 'bg-indigo-100'  },
    purple:  { bg: 'bg-purple-50',  text: 'text-purple-600',  icon: 'bg-purple-100'  },
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', icon: 'bg-emerald-100' },
    amber:   { bg: 'bg-amber-50',   text: 'text-amber-600',   icon: 'bg-amber-100'   },
    red:     { bg: 'bg-red-50',     text: 'text-red-600',     icon: 'bg-red-100'     },
    blue:    { bg: 'bg-blue-50',    text: 'text-blue-600',    icon: 'bg-blue-100'    }
  };

  const c = colorMap[color] || colorMap.indigo;

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-md">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-200 rounded w-1/2" />
          <div className="h-8 bg-gray-200 rounded w-3/4" />
          <div className="h-3 bg-gray-200 rounded w-2/3" />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -2, boxShadow: '0 10px 40px rgba(0,0,0,0.08)' }}
      transition={{ duration: 0.2 }}
      className="bg-white rounded-2xl border border-gray-100 p-5 shadow-md"
    >
      <div className="flex items-start justify-between mb-4">
        {/* Icon */}
        {icon && (
          <div className={`w-10 h-10 ${c.icon} ${c.text} rounded-xl
                           flex items-center justify-center flex-shrink-0`}>
            {icon}
          </div>
        )}

        {/* Trend badge */}
        {trend !== undefined && trend !== null && (
          <span className={`text-xs font-bold px-2 py-1 rounded-full
            ${trend.isPositive
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-red-100 text-red-700'
            }`}>
            {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
          </span>
        )}
      </div>

      <p className="text-sm text-gray-500 font-medium mb-1">{title}</p>
      <p className={`text-2xl font-black ${c.text}`}>{value}</p>
      {subtitle && (
        <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
      )}
    </motion.div>
  );
}