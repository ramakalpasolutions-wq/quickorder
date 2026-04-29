'use client';

/**
 * Store Grid Component
 * Displays a grid of store cards with filtering and sorting
 */

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { SlidersHorizontal } from 'lucide-react';
import StoreCard from './StoreCard.js';
import { StoreCardSkeleton } from '../ui/Skeleton.js';
import EmptyState from '../ui/EmptyState.js';
import Tabs from '../ui/Tabs.js';

const SORT_OPTIONS = [
  { id: 'rating',      label: '⭐ Rating'       },
  { id: 'deliveryFee', label: '🚴 Delivery Fee'  },
  { id: 'prepTime',    label: '⚡ Fastest'       }
];

export default function StoreGrid({
  stores    = [],
  loading   = false,
  category  = 'all',
  showFilter = true,
  title,
  emptyMessage = 'No stores found in your area'
}) {
  const [sortBy,     setSortBy]     = useState('rating');
  const [filterOpen, setFilterOpen] = useState(false);
  const [onlyOpen,   setOnlyOpen]   = useState(false);

  // ── Sort and filter ───────────────────────────────────────────────────────
  const processedStores = useMemo(() => {
    let result = [...stores];

    if (onlyOpen) result = result.filter(s => s.isOpen);

    switch (sortBy) {
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      case 'deliveryFee':
        result.sort((a, b) => a.deliveryFee - b.deliveryFee);
        break;
      case 'prepTime':
        result.sort((a, b) => a.avgPrepTime - b.avgPrepTime);
        break;
    }

    return result;
  }, [stores, sortBy, onlyOpen]);

  return (
    <div>
      {/* ── Header ── */}
      {(title || showFilter) && (
        <div className="flex items-center justify-between mb-5">
          {title && (
            <h2 className="text-xl font-black text-gray-900">{title}</h2>
          )}

          {showFilter && (
            <div className="flex items-center gap-2">
              {/* Open now toggle */}
              <button
                onClick={() => setOnlyOpen(!onlyOpen)}
                className={`px-3 py-1.5 text-xs font-bold rounded-full border-2
                           transition-all duration-200
                           ${onlyOpen
                             ? 'bg-emerald-500 text-white border-emerald-500'
                             : 'bg-white text-gray-600 border-gray-200'}`}
              >
                🟢 Open Now
              </button>

              {/* Sort dropdown */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none pl-3 pr-8 py-1.5 text-xs font-bold
                             rounded-full border-2 border-gray-200 bg-white
                             text-gray-600 cursor-pointer focus:outline-none
                             focus:border-indigo-400 transition-all duration-200"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
                <SlidersHorizontal
                  size={12}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2
                             text-gray-400 pointer-events-none"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Loading skeletons ── */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <StoreCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* ── Store grid ── */}
      {!loading && processedStores.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {processedStores.map((store, i) => (
            <motion.div
              key={store._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <StoreCard store={store} />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* ── Empty state ── */}
      {!loading && processedStores.length === 0 && (
        <EmptyState
          emoji="🏪"
          title="No Stores Found"
          message={emptyMessage}
          actionLabel="Browse All Categories"
          onAction={() => window.location.href = '/home'}
        />
      )}
    </div>
  );
}