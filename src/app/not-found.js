'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50
                    flex items-center justify-center p-4">
      <div className="text-center max-w-md mx-auto">

        {/* ── Animated 404 ── */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1,   opacity: 1 }}
          transition={{ type: 'spring', duration: 0.8 }}
          className="mb-8"
        >
          <div className="text-8xl font-black text-transparent bg-clip-text
                          bg-gradient-to-r from-indigo-500 to-purple-600 mb-4">
            404
          </div>
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="text-6xl"
          >
            🛵
          </motion.div>
        </motion.div>

        {/* ── Message ── */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0,  opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
        >
          <h1 className="text-2xl font-bold text-gray-900 mb-3">
            Oops! Page Not Found
          </h1>
          <p className="text-gray-500 mb-8 leading-relaxed">
            Looks like our rider got lost! The page you&apos;re looking for
            doesn&apos;t exist or has been moved.
          </p>
        </motion.div>

        {/* ── Actions ── */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0,  opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="flex flex-col sm:flex-row gap-3 justify-center"
        >
          <Link href="/">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-indigo-500 to-purple-600
                         text-white font-semibold rounded-2xl shadow-lg
                         hover:shadow-indigo-200 transition-all duration-300"
            >
              🏠 Go Home
            </motion.button>
          </Link>

          <Link href="/home">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-full sm:w-auto px-8 py-3 bg-white text-indigo-600
                         font-semibold rounded-2xl border-2 border-indigo-200
                         hover:border-indigo-400 transition-all duration-300"
            >
              🛒 Order Now
            </motion.button>
          </Link>
        </motion.div>

      </div>
    </div>
  );
}