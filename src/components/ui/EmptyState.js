'use client';

/**
 * EmptyState Component
 * Displays visual feedback when lists or searches are empty
 */

import { motion } from 'framer-motion';
import Button from './Button.js';

export default function EmptyState({
  title,
  message,
  emoji       = '🔍',
  actionLabel,
  onAction,
  className   = ''
}) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 px-6 text-center ${className}`}>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="text-7xl mb-6"
      >
        {emoji}
      </motion.div>
      <h3 className="text-xl font-black text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500 max-w-xs mb-8 leading-relaxed">
        {message}
      </p>
      {actionLabel && (
        <Button variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}