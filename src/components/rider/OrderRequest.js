'use client';

/**
 * Order Request Component
 * Popup that appears when a new order is assigned to rider
 * Has 30-second countdown timer
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Package, DollarSign, Clock } from 'lucide-react';
import { formatPrice } from '../../lib/helpers.js';

export default function OrderRequest({ order, onAccept, onReject, timeoutSeconds = 30 }) {
  const [timeLeft,  setTimeLeft]  = useState(timeoutSeconds);
  const [accepting, setAccepting] = useState(false);

  // ── Countdown timer ───────────────────────────────────────────────────────
  useEffect(() => {
    if (timeLeft <= 0) {
      onReject?.('timeout');
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, onReject]);

  const handleAccept = async () => {
    setAccepting(true);
    await onAccept?.(order._id);
  };

  const progressPct = (timeLeft / timeoutSeconds) * 100;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      >
        {/* Backdrop */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

        {/* Card */}
        <motion.div
          initial={{ y: '100%', scale: 0.95 }}
          animate={{ y: 0, scale: 1 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl
                     overflow-hidden z-10"
        >
          {/* ── Timer progress bar ── */}
          <div className="h-2 bg-gray-100">
            <motion.div
              initial={{ width: '100%' }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.5 }}
              className={`h-full transition-colors duration-300 ${
                progressPct > 60 ? 'bg-emerald-500' :
                progressPct > 30 ? 'bg-amber-500'   : 'bg-red-500'
              }`}
            />
          </div>

          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-black text-indigo-200 uppercase tracking-wider">
                  New Order Request!
                </p>
                <p className="text-white font-black text-lg">
                  {order?.orderNumber}
                </p>
              </div>
              <div className="text-center">
                <motion.div
                  animate={{ scale: timeLeft <= 10 ? [1, 1.2, 1] : 1 }}
                  transition={{ duration: 0.5, repeat: timeLeft <= 10 ? Infinity : 0 }}
                  className={`
                    w-14 h-14 rounded-2xl flex items-center justify-center
                    font-black text-2xl
                    ${timeLeft > 15 ? 'bg-white/20 text-white' :
                      timeLeft > 5  ? 'bg-amber-400 text-white' :
                                      'bg-red-500 text-white'    }
                  `}
                >
                  {timeLeft}
                </motion.div>
                <p className="text-xs text-indigo-200 mt-1">seconds</p>
              </div>
            </div>
          </div>

          {/* Order details */}
          <div className="px-5 py-4 space-y-4">
            {/* Earnings */}
            <div className="flex items-center gap-3 p-3 bg-emerald-50
                            border border-emerald-200 rounded-2xl">
              <DollarSign size={20} className="text-emerald-600" />
              <div>
                <p className="text-xs text-emerald-600 font-bold">Your Earnings</p>
                <p className="text-xl font-black text-emerald-700">
                  {formatPrice(order?.riderEarning || 55)}
                </p>
              </div>
            </div>

            {/* Route info */}
            <div className="space-y-2">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-orange-100 rounded-lg
                                flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Package size={12} className="text-orange-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">Pickup</p>
                  <p className="text-sm font-bold text-gray-900">
                    {order?.storeId?.name || 'Store'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {(order?.riderToStoreKm || 1.2).toFixed(1)} km away
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-indigo-100 rounded-lg
                                flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin size={12} className="text-indigo-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">Deliver To</p>
                  <p className="text-sm font-bold text-gray-900 line-clamp-1">
                    {order?.deliveryAddress?.fullAddress || 'Customer address'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {(order?.deliveryDistanceKm || 3.5).toFixed(1)} km total
                  </p>
                </div>
              </div>
            </div>

            {/* Items summary */}
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Clock size={12} />
              <span>
                {order?.items?.length || 0} item{order?.items?.length !== 1 ? 's' : ''} ·
                Prep time: {order?.estimatedDeliveryMin || 20} min
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="px-5 pb-5 flex gap-3">
            <button
              onClick={() => onReject?.('declined')}
              className="flex-1 py-3 bg-gray-100 hover:bg-gray-200
                         text-gray-700 font-black rounded-2xl
                         transition-all duration-200"
            >
              ✕ Decline
            </button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleAccept}
              disabled={accepting}
              className="flex-2 flex-1 py-3 bg-gradient-to-r from-emerald-500 to-green-600
                         text-white font-black rounded-2xl shadow-lg shadow-emerald-200
                         disabled:opacity-70 transition-all duration-200"
            >
              {accepting ? '⏳ Accepting...' : '✓ Accept Order'}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}