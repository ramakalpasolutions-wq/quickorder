'use client';

import { motion } from 'framer-motion';

export default function Loading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50
                    flex items-center justify-center">
      <div className="text-center">

        {/* ── Animated Logo ── */}
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          className="mb-6"
        >
          <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600
                          rounded-3xl flex items-center justify-center mx-auto shadow-xl
                          shadow-indigo-200">
            <span className="text-4xl">⚡</span>
          </div>
        </motion.div>

        {/* ── Spinner Dots ── */}
        <div className="flex items-center justify-center gap-2 mb-4">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              animate={{ y: [0, -8, 0], opacity: [0.4, 1, 0.4] }}
              transition={{
                duration: 0.8,
                repeat:   Infinity,
                delay:    i * 0.15,
                ease:     'easeInOut'
              }}
              className="w-2.5 h-2.5 rounded-full bg-indigo-500"
            />
          ))}
        </div>

        {/* ── Text ── */}
        <motion.p
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-gray-500 font-medium text-sm"
        >
          Loading QuickDrop...
        </motion.p>

      </div>
    </div>
  );
}