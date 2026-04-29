'use client';

/**
 * Switch Component
 * Reusable toggle switch for boolean settings
 * Includes Framer Motion animations and haptic-like feedback
 */

import { motion } from 'framer-motion';

export default function Switch({
  checked    = false,
  onChange,
  disabled   = false,
  label      = '',
  size       = 'md',    // 'sm' | 'md' | 'lg'
  color      = 'indigo', // 'indigo' | 'emerald' | 'rose'
  className  = ''
}) {
  const sizeMap = {
    sm: { track: 'w-8 h-4.5', thumb: 'w-3 h-3', translate: '16px' },
    md: { track: 'w-11 h-6', thumb: 'w-4.5 h-4.5', translate: '20px' },
    lg: { track: 'w-14 h-8', thumb: 'w-6 h-6', translate: '24px' }
  };

  const s = sizeMap[size] || sizeMap.md;

  const colorMap = {
    indigo:  checked ? 'bg-indigo-500' : 'bg-gray-200',
    emerald: checked ? 'bg-emerald-500' : 'bg-gray-200',
    rose:    checked ? 'bg-rose-500' : 'bg-gray-200'
  };

  return (
    <label className={`inline-flex items-center cursor-pointer select-none group ${className}`}>
      {/* ── Toggle Track ── */}
      <div className="relative">
        <input
          type="checkbox"
          className="sr-only"
          checked={checked}
          onChange={(e) => !disabled && onChange?.(e.target.checked)}
          disabled={disabled}
        />
        <motion.div
          animate={{ backgroundColor: checked ? undefined : '#e5e7eb' }}
          className={`
            ${s.track} rounded-full transition-colors duration-200
            ${colorMap[color]}
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            group-hover:ring-4 group-hover:ring-gray-100 group-active:ring-gray-200
          `}
        >
          {/* ── Toggle Thumb ── */}
          <motion.div
            initial={false}
            animate={{ x: checked ? s.translate : '4px' }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className={`
              ${s.thumb} bg-white rounded-full shadow-sm
              absolute top-1/2 -translate-y-1/2
            `}
          />
        </motion.div>
      </div>

      {/* ── Label ── */}
      {label && (
        <span className={`ml-3 text-sm font-semibold text-gray-700 ${disabled ? 'opacity-50' : ''}`}>
          {label}
        </span>
      )}
    </label>
  );
}