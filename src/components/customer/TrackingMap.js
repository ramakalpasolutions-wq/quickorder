'use client';

/**
 * Tracking Map Component
 * Shows order tracking with animated rider location
 * Uses placeholder when Google Maps API is not configured
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navigation, MapPin, Store, RefreshCw } from 'lucide-react';

export default function TrackingMap({
  order,
  riderLocation,
  onRefresh,
  refreshing = false
}) {
  const [eta, setEta] = useState(order?.estimatedDeliveryMin || 20);

  // Simulate ETA countdown
  useEffect(() => {
    if (!['out_for_delivery', 'picked_up'].includes(order?.status)) return;
    const timer = setInterval(() => {
      setEta(prev => Math.max(1, prev - 1));
    }, 60000);
    return () => clearInterval(timer);
  }, [order?.status]);

  return (
    <div className="space-y-4">

      {/* ── Map Placeholder ── */}
      <div className="relative bg-gradient-to-br from-indigo-100 via-blue-50 to-purple-100
                      rounded-3xl overflow-hidden shadow-inner"
           style={{ height: '280px' }}>

        {/* Grid lines (simulated map) */}
        <div className="absolute inset-0 opacity-20"
             style={{
               backgroundImage: `
                 linear-gradient(rgba(99,102,241,0.3) 1px, transparent 1px),
                 linear-gradient(90deg, rgba(99,102,241,0.3) 1px, transparent 1px)
               `,
               backgroundSize: '40px 40px'
             }} />

        {/* Roads (decorative) */}
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-0 right-0 h-1.5 bg-white/60 -translate-y-1/2" />
          <div className="absolute top-0 bottom-0 left-1/3 w-1.5 bg-white/60" />
          <div className="absolute top-0 bottom-0 right-1/4 w-1 bg-white/40" />
          <div className="absolute top-1/4 left-0 right-0 h-0.5 bg-white/30" />
          <div className="absolute top-3/4 left-0 right-0 h-0.5 bg-white/30" />
        </div>

        {/* Store marker */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-1/4 left-1/3 -translate-x-1/2 -translate-y-1/2 z-10"
        >
          <div className="relative">
            <div className="w-10 h-10 bg-orange-500 rounded-2xl
                            flex items-center justify-center shadow-xl text-xl">
              🏪
            </div>
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2
                            w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px]
                            border-transparent border-t-orange-500" />
          </div>
          <p className="text-xs font-black text-gray-700 text-center mt-1 whitespace-nowrap
                        bg-white/80 px-1.5 py-0.5 rounded-full">
            Store
          </p>
        </motion.div>

        {/* Animated rider marker */}
        {riderLocation && (
          <motion.div
            animate={{
              left:   `${45 + Math.sin(Date.now() / 2000) * 5}%`,
              top:    `${50 + Math.cos(Date.now() / 2000) * 5}%`
            }}
            transition={{ duration: 2, ease: 'linear' }}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="relative"
            >
              <div className="w-12 h-12 bg-indigo-600 rounded-2xl
                              flex items-center justify-center shadow-xl text-2xl
                              ring-4 ring-indigo-200">
                🏍️
              </div>
              {/* Pulse ring */}
              <motion.div
                animate={{ scale: [1, 2], opacity: [0.6, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="absolute inset-0 bg-indigo-400 rounded-2xl"
              />
            </motion.div>
          </motion.div>
        )}

        {/* Destination marker */}
        <motion.div
          initial={{ scale: 0, y: -20 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', delay: 0.3 }}
          className="absolute bottom-1/4 right-1/4 -translate-x-1/2 -translate-y-1/2 z-10"
        >
          <div className="relative">
            <div className="w-10 h-10 bg-emerald-500 rounded-full
                            flex items-center justify-center shadow-xl">
              <MapPin size={20} className="text-white" />
            </div>
            <motion.div
              animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute inset-0 bg-emerald-400 rounded-full"
            />
          </div>
          <p className="text-xs font-black text-gray-700 text-center mt-1
                        bg-white/80 px-1.5 py-0.5 rounded-full whitespace-nowrap">
            You
          </p>
        </motion.div>

        {/* Route line (animated dashes) */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <motion.path
            d="M 33% 25% Q 40% 50% 75% 75%"
            stroke="#6366f1"
            strokeWidth="3"
            strokeDasharray="8 6"
            fill="none"
            strokeLinecap="round"
            animate={{ strokeDashoffset: [0, -28] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* ETA badge */}
        <div className="absolute top-4 left-4 z-20">
          <motion.div
            animate={{ scale: [1, 1.02, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="bg-white/95 backdrop-blur-sm rounded-2xl
                       px-4 py-2.5 shadow-xl border border-indigo-100"
          >
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">ETA</p>
            <p className="text-2xl font-black text-indigo-700 leading-tight">
              {eta} <span className="text-base font-bold">min</span>
            </p>
          </motion.div>
        </div>

        {/* Refresh button */}
        <button
          onClick={onRefresh}
          disabled={refreshing}
          className="absolute top-4 right-4 z-20 w-9 h-9
                     bg-white/90 backdrop-blur-sm rounded-xl shadow-lg
                     flex items-center justify-center
                     hover:bg-white transition-all duration-200"
        >
          <RefreshCw
            size={16}
            className={`text-gray-600 ${refreshing ? 'animate-spin' : ''}`}
          />
        </button>
      </div>

      {/* ── Status bar ── */}
      <div className="flex items-center gap-3 p-4 bg-indigo-50
                      border border-indigo-100 rounded-2xl">
        <motion.span
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-2xl"
        >
          {order?.status === 'out_for_delivery' ? '🚀' :
           order?.status === 'picked_up'        ? '🛵' :
           order?.status === 'preparing'        ? '👨‍🍳' :
           order?.status === 'ready'            ? '📦' : '✅'}
        </motion.span>
        <div>
          <p className="font-black text-indigo-900 text-sm">
            {order?.status === 'out_for_delivery' ? 'Rider is on the way!'     :
             order?.status === 'picked_up'        ? 'Order picked up!'         :
             order?.status === 'preparing'        ? 'Store is preparing order' :
             order?.status === 'ready'            ? 'Ready! Finding a rider'   :
             'Checking status...'}
          </p>
          <p className="text-xs text-indigo-600 mt-0.5">
            {order?.riderName && `Rider: ${order.riderName}`}
          </p>
        </div>
      </div>
    </div>
  );
}