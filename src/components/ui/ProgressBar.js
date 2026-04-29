'use client';

/**
 * ProgressBar Component
 * Visual progress indicator for orders or tasks
 */

import { motion } from 'framer-motion';

export default function ProgressBar({
  progress  = 0, // 0 to 100
  color     = 'indigo',
  showLabel = false,
  size      = 'md', // 'sm' | 'md' | 'lg'
  className = ''
}) {
  const colorMap = {
    indigo:  'bg-indigo-500',
    emerald: 'bg-emerald-500',
    amber:   'bg-amber-500',
    rose:    'bg-rose-500'
  };

  const sizeMap = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-4'
  };

  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex justify-between text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">
          <span>Progress</span>
          <span>{Math.round(progress)}%</span>
        </div>
      )}
      <div className={`w-full ${sizeMap[size]} bg-gray-100 rounded-full overflow-hidden`}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className={`h-full ${colorMap[color] || colorMap.indigo} rounded-full`}
        />
      </div>
    </div>
  );
}