'use client';

/**
 * Loader Component - Fixed hydration mismatch
 * All className strings are single-line (no template literal newlines)
 */

import { motion } from 'framer-motion';

// ─── Spinner Loader ───────────────────────────────────────────────────────────
export default function Loader({ size = 'md', color = 'indigo', text, fullScreen = false, className = '' }) {
  const sizeMap = {
    xs: 'w-4 h-4 border-2',
    sm: 'w-6 h-6 border-2',
    md: 'w-10 h-10 border-3',
    lg: 'w-14 h-14 border-4',
    xl: 'w-20 h-20 border-4'
  };

  const colorMap = {
    indigo:  'border-indigo-500',
    purple:  'border-purple-500',
    emerald: 'border-emerald-500',
    amber:   'border-amber-500',
    red:     'border-red-500',
    white:   'border-white'
  };

  const spinner = (
    <div className={`text-center ${className}`}>
      <div className={`${sizeMap[size] || sizeMap.md} ${colorMap[color] || colorMap.indigo} border-t-transparent rounded-full animate-spin mx-auto`} />
      {text && <p className="mt-3 text-sm text-gray-500 font-medium">{text}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
}

// ─── Dots Loader ──────────────────────────────────────────────────────────────
export function DotsLoader({ color = 'indigo', size = 'md', className = '' }) {
  const sizeMap  = { sm: 'w-1.5 h-1.5', md: 'w-2 h-2', lg: 'w-3 h-3' };
  const colorMap = {
    indigo:  'bg-indigo-500',
    purple:  'bg-purple-500',
    emerald: 'bg-emerald-500',
    white:   'bg-white',
    gray:    'bg-gray-400'
  };

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
          className={`rounded-full flex-shrink-0 ${sizeMap[size] || sizeMap.md} ${colorMap[color] || colorMap.indigo}`}
        />
      ))}
    </div>
  );
}

// ─── Page Loader ──────────────────────────────────────────────────────────────
export function PageLoader({ text = 'Loading...' }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <div className="text-center">
        <motion.div
          animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-5xl mb-6"
        >
          ⚡
        </motion.div>
        <DotsLoader color="indigo" size="md" className="justify-center mb-3" />
        <p className="text-sm text-gray-500 font-medium">{text}</p>
      </div>
    </div>
  );
}

// ─── Inline Loader ────────────────────────────────────────────────────────────
export function InlineLoader({ text = 'Loading...' }) {
  return (
    <div className="flex items-center gap-3 py-4 px-5 text-gray-500">
      <DotsLoader size="sm" color="gray" />
      <span className="text-sm">{text}</span>
    </div>
  );
}