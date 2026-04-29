'use client';

/**
 * Promo Code Card Component
 * Displays available promo codes with copy functionality
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, Tag, Clock } from 'lucide-react';
import { formatDate } from '../../lib/helpers.js';

export default function PromoCard({ promo, onApply }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promo.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const typeLabels = {
    percentage:    `${promo.value}% OFF`,
    flat:          `₹${promo.value} OFF`,
    free_delivery: 'FREE DELIVERY',
    cashback:      `${promo.value}% CASHBACK`
  };

  const typeColors = {
    percentage:    'from-indigo-500 to-purple-600',
    flat:          'from-emerald-500 to-teal-600',
    free_delivery: 'from-blue-500 to-cyan-600',
    cashback:      'from-amber-500 to-orange-600'
  };

  return (
    <motion.div
      whileHover={{ y: -3, boxShadow: '0 12px 40px rgba(0,0,0,0.1)' }}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
    >
      {/* ── Colored header ── */}
      <div className={`
        bg-gradient-to-r ${typeColors[promo.type] || typeColors.percentage}
        px-5 py-4 flex items-center justify-between
      `}>
        <div>
          <p className="text-xs font-black text-white/80 uppercase tracking-wider mb-1">
            {typeLabels[promo.type]}
          </p>
          <p className="text-2xl font-black text-white">{promo.code}</p>
        </div>
        <Tag size={32} className="text-white/30" />
      </div>

      {/* ── Details ── */}
      <div className="px-5 py-4 space-y-3">
        <p className="text-sm font-semibold text-gray-700">
          {promo.type === 'percentage'    && `Get ${promo.value}% off (max ₹${promo.maxDiscount || '∞'})`}
          {promo.type === 'flat'          && `Flat ₹${promo.value} off on your order`}
          {promo.type === 'free_delivery' && 'Free delivery on this order'}
          {promo.type === 'cashback'      && `${promo.value}% cashback to your wallet`}
        </p>

        {promo.minOrderAmount > 0 && (
          <p className="text-xs text-gray-500">
            Min order: ₹{promo.minOrderAmount}
          </p>
        )}

        {promo.expiresAt && (
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Clock size={11} />
            Expires {formatDate(promo.expiresAt)}
          </div>
        )}

        {/* ── Actions ── */}
        <div className="flex gap-2 pt-1">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleCopy}
            className={`
              flex-1 flex items-center justify-center gap-2
              py-2.5 rounded-xl text-sm font-black
              transition-all duration-200
              ${copied
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }
            `}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copied!' : 'Copy Code'}
          </motion.button>

          {onApply && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onApply(promo.code)}
              className="flex-1 py-2.5 rounded-xl text-sm font-black
                         bg-indigo-600 text-white hover:bg-indigo-700
                         transition-all duration-200"
            >
              Apply Now
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  );
}