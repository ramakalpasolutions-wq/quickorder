'use client';

/**
 * Button Component
 * Reusable button with multiple variants, sizes, and states
 * Includes loading spinner, icon support, and Framer Motion animations
 */

import { motion } from 'framer-motion';

// ─── Variant Styles ───────────────────────────────────────────────────────────
const VARIANTS = {
  primary:   `bg-gradient-to-r from-indigo-500 to-purple-600 text-white
               hover:from-indigo-600 hover:to-purple-700
               shadow-lg shadow-indigo-200 hover:shadow-indigo-300
               active:from-indigo-700 active:to-purple-800`,

  secondary: `bg-white text-indigo-600 border-2 border-indigo-200
               hover:border-indigo-400 hover:bg-indigo-50
               active:bg-indigo-100`,

  danger:    `bg-gradient-to-r from-red-500 to-rose-600 text-white
               hover:from-red-600 hover:to-rose-700
               shadow-lg shadow-red-200 hover:shadow-red-300
               active:from-red-700 active:to-rose-800`,

  success:   `bg-gradient-to-r from-emerald-500 to-green-600 text-white
               hover:from-emerald-600 hover:to-green-700
               shadow-lg shadow-emerald-200
               active:from-emerald-700 active:to-green-800`,

  warning:   `bg-gradient-to-r from-amber-400 to-orange-500 text-white
               hover:from-amber-500 hover:to-orange-600
               shadow-lg shadow-amber-200
               active:from-amber-600 active:to-orange-700`,

  ghost:     `bg-transparent text-gray-600
               hover:bg-gray-100 hover:text-gray-900
               active:bg-gray-200`,

  outline:   `bg-transparent text-gray-700 border-2 border-gray-300
               hover:border-gray-400 hover:bg-gray-50
               active:bg-gray-100`,

  dark:      `bg-gray-900 text-white
               hover:bg-gray-800 active:bg-gray-700
               shadow-lg shadow-gray-300`,

  link:      `bg-transparent text-indigo-600 underline-offset-4
               hover:underline hover:text-indigo-700
               active:text-indigo-800 p-0 h-auto`
};

// ─── Size Styles ──────────────────────────────────────────────────────────────
const SIZES = {
  xs:  'h-7  px-3 text-xs  rounded-lg  gap-1',
  sm:  'h-9  px-4 text-sm  rounded-xl  gap-1.5',
  md:  'h-11 px-5 text-sm  rounded-xl  gap-2',
  lg:  'h-12 px-6 text-base rounded-2xl gap-2',
  xl:  'h-14 px-8 text-lg  rounded-2xl gap-2.5',
  icon:'h-10 w-10 rounded-xl p-0'
};

// ─── Loading Spinner ──────────────────────────────────────────────────────────
function Spinner({ size = 'sm' }) {
  const spinnerSizes = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
    xl: 'w-5 h-5'
  };

  return (
    <svg
      className={`${spinnerSizes[size] || 'w-4 h-4'} animate-spin`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12" cy="12" r="10"
        stroke="currentColor" strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

// ─── Button Component ─────────────────────────────────────────────────────────
export default function Button({
  children,
  variant    = 'primary',
  size       = 'md',
  loading    = false,
  disabled   = false,
  icon       = null,       // Icon element rendered on left
  iconRight  = null,       // Icon element rendered on right
  fullWidth  = false,
  className  = '',
  onClick,
  type       = 'button',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <motion.button
      type={type}
      onClick={isDisabled ? undefined : onClick}
      disabled={isDisabled}
      whileHover={isDisabled ? {} : { scale: 1.02 }}
      whileTap={isDisabled   ? {} : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      className={`
        inline-flex items-center justify-center font-semibold
        transition-all duration-300 cursor-pointer select-none
        focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2
        ${VARIANTS[variant] || VARIANTS.primary}
        ${SIZES[size]       || SIZES.md}
        ${fullWidth ? 'w-full' : ''}
        ${isDisabled ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}
        ${className}
      `}
      {...props}
    >
      {/* Loading spinner replaces left icon */}
      {loading ? (
        <Spinner size={size} />
      ) : icon ? (
        <span className="flex-shrink-0">{icon}</span>
      ) : null}

      {/* Button text */}
      {children && (
        <span className={size === 'icon' ? 'sr-only' : ''}>
          {children}
        </span>
      )}

      {/* Right icon */}
      {iconRight && !loading && (
        <span className="flex-shrink-0">{iconRight}</span>
      )}
    </motion.button>
  );
}