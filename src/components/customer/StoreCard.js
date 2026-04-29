'use client';

/**
 * Store Card Component
 * Displays store info in a card format
 * Used in store listings and search results
 */

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Star, Clock, Bike, ChevronRight, Heart } from 'lucide-react';
import { useState } from 'react';
import Badge from '../ui/Badge.js';

// ─── Category Emoji Map ───────────────────────────────────────────────────────
const CATEGORY_EMOJIS = {
  food:     '🍔',
  grocery:  '🛒',
  pharmacy: '💊',
  courier:  '📦'
};

const CATEGORY_COLORS = {
  food:     'bg-orange-100 text-orange-700',
  grocery:  'bg-emerald-100 text-emerald-700',
  pharmacy: 'bg-blue-100 text-blue-700',
  courier:  'bg-purple-100 text-purple-700'
};

export default function StoreCard({ store, variant = 'default' }) {
  const [isSaved, setIsSaved] = useState(false);

  // Compact variant for horizontal scroll
  if (variant === 'compact') {
    return (
      <Link href={`/stores/${store._id}`}>
        <motion.div
          whileHover={{ y: -4, boxShadow: '0 12px 40px rgba(0,0,0,0.1)' }}
          whileTap={{ scale: 0.98 }}
          className="flex-shrink-0 w-48 bg-white rounded-2xl border border-gray-100
                     shadow-sm overflow-hidden cursor-pointer transition-all duration-300"
        >
          {/* Cover */}
          <div className={`h-24 flex items-center justify-center text-5xl
                          bg-gradient-to-br
                          ${store.category === 'food'     ? 'from-orange-100 to-red-100'    : ''}
                          ${store.category === 'grocery'  ? 'from-emerald-100 to-green-100' : ''}
                          ${store.category === 'pharmacy' ? 'from-blue-100 to-cyan-100'     : ''}
                          ${store.category === 'courier'  ? 'from-purple-100 to-violet-100' : ''}
                          `}>
            {CATEGORY_EMOJIS[store.category]}
          </div>
          <div className="p-3">
            <p className="font-black text-gray-900 text-sm truncate">{store.name}</p>
            <div className="flex items-center gap-1 mt-1">
              <Star size={11} className="text-amber-400 fill-amber-400" />
              <span className="text-xs font-bold text-gray-700">{store.rating}</span>
              <span className="text-xs text-gray-400">·</span>
              <span className="text-xs text-gray-500">{store.avgPrepTime}m</span>
            </div>
          </div>
        </motion.div>
      </Link>
    );
  }

  return (
    <Link href={`/stores/${store._id}`}>
      <motion.div
        whileHover={{ y: -4, boxShadow: '0 16px 50px rgba(0,0,0,0.1)' }}
        whileTap={{ scale: 0.98 }}
        className="group relative bg-white rounded-3xl border border-gray-100
                   shadow-md overflow-hidden cursor-pointer transition-all duration-300"
      >
        {/* ── Cover Image / Placeholder ── */}
        <div className={`
          relative h-40 flex items-center justify-center overflow-hidden
          bg-gradient-to-br
          ${store.category === 'food'     ? 'from-orange-100 to-red-100'    : ''}
          ${store.category === 'grocery'  ? 'from-emerald-100 to-green-100' : ''}
          ${store.category === 'pharmacy' ? 'from-blue-100 to-cyan-100'     : ''}
          ${store.category === 'courier'  ? 'from-purple-100 to-violet-100' : ''}
        `}>
          <motion.span
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="text-7xl"
          >
            {CATEGORY_EMOJIS[store.category]}
          </motion.span>

          {/* Badges overlay */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {store.isFeatured && (
              <span className="text-xs font-black text-white
                               bg-gradient-to-r from-amber-400 to-orange-500
                               px-2.5 py-1 rounded-full shadow-sm">
                ⭐ Featured
              </span>
            )}
            {!store.isOpen && (
              <span className="text-xs font-black text-white
                               bg-gray-700 px-2.5 py-1 rounded-full">
                Closed
              </span>
            )}
          </div>

          {/* Category badge */}
          <span className={`
            absolute top-3 right-3 text-xs font-bold px-2.5 py-1 rounded-full
            ${CATEGORY_COLORS[store.category]}
          `}>
            {store.category}
          </span>

          {/* Save / Heart button */}
          <button
            onClick={(e) => {
              e.preventDefault();
              setIsSaved(!isSaved);
            }}
            className="absolute bottom-3 right-3 w-8 h-8
                       bg-white/90 backdrop-blur-sm rounded-full
                       flex items-center justify-center shadow-sm
                       hover:scale-110 transition-transform duration-200"
          >
            <Heart
              size={15}
              className={isSaved ? 'fill-red-500 text-red-500' : 'text-gray-400'}
            />
          </button>
        </div>

        {/* ── Card Body ── */}
        <div className="p-4">
          {/* Name + Delivery fee */}
          <div className="flex items-start justify-between mb-2 gap-2">
            <h3 className="font-black text-gray-900 text-base leading-tight flex-1">
              {store.name}
            </h3>
            <span className="text-xs font-bold text-gray-500 flex-shrink-0 mt-0.5">
              ₹{store.deliveryFee} delivery
            </span>
          </div>

          {/* Description */}
          {store.description && (
            <p className="text-xs text-gray-500 mb-3 line-clamp-2 leading-relaxed">
              {store.description}
            </p>
          )}

          {/* Meta row */}
          <div className="flex items-center gap-3 text-sm">
            {/* Rating */}
            <div className="flex items-center gap-1">
              <Star size={13} className="text-amber-400 fill-amber-400" />
              <span className="font-black text-gray-900">{store.rating}</span>
              <span className="text-gray-400 text-xs">({store.totalRatings})</span>
            </div>

            <span className="text-gray-200">|</span>

            {/* Prep time */}
            <div className="flex items-center gap-1 text-gray-600">
              <Clock size={13} className="text-gray-400" />
              <span className="font-semibold">{store.avgPrepTime} min</span>
            </div>

            <span className="text-gray-200">|</span>

            {/* Min order */}
            {store.minOrderAmount > 0 && (
              <div className="flex items-center gap-1 text-gray-600">
                <span className="font-semibold">Min ₹{store.minOrderAmount}</span>
              </div>
            )}
          </div>

          {/* Tags */}
          {store.tags && store.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3">
              {store.tags.slice(0, 3).map((tag) => (
                <span key={tag}
                      className="text-xs text-gray-500 bg-gray-50
                                 border border-gray-100 px-2 py-0.5 rounded-full">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* ── Hover arrow ── */}
        <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100
                        transition-opacity duration-200">
          <div className="w-7 h-7 bg-indigo-500 rounded-full
                          flex items-center justify-center">
            <ChevronRight size={14} className="text-white" />
          </div>
        </div>
      </motion.div>
    </Link>
  );
}