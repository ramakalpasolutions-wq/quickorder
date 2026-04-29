'use client';

/**
 * Filter Panel Component
 * Filtering options for store/product listings
 */

import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import Button from '../ui/Button.js';

const SORT_OPTIONS = [
  { id: 'rating',      label: '⭐ Highest Rated'   },
  { id: 'deliveryFee', label: '🚴 Lowest Delivery'  },
  { id: 'prepTime',    label: '⚡ Fastest'          },
  { id: 'distance',    label: '📍 Nearest'          }
];

const PRICE_RANGES = [
  { id: 'all',   label: 'All Prices'     },
  { id: 'low',   label: 'Under ₹100'    },
  { id: 'mid',   label: '₹100 - ₹300'  },
  { id: 'high',  label: 'Above ₹300'   }
];

export default function FilterPanel({
  filters,
  onChange,
  onClear,
  onApply,
  className = ''
}) {
  return (
    <div className={`bg-white rounded-3xl border border-gray-100 p-5 space-y-6 ${className}`}>

      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-base font-black text-gray-900">Filters</h3>
        <button
          onClick={onClear}
          className="text-xs font-bold text-red-500 hover:text-red-700
                     flex items-center gap-1 transition-colors"
        >
          <X size={13} /> Clear All
        </button>
      </div>

      {/* Sort by */}
      <div>
        <p className="text-xs font-black text-gray-700 uppercase tracking-wider mb-3">
          Sort By
        </p>
        <div className="grid grid-cols-2 gap-2">
          {SORT_OPTIONS.map((opt) => (
            <motion.button
              key={opt.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => onChange({ ...filters, sortBy: opt.id })}
              className={`
                px-3 py-2.5 rounded-xl text-xs font-bold text-left
                transition-all duration-200
                ${filters.sortBy === opt.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }
              `}
            >
              {opt.label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Open now */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-black text-gray-700 uppercase tracking-wider">
          Open Now Only
        </p>
        <button
          onClick={() => onChange({ ...filters, onlyOpen: !filters.onlyOpen })}
          className={`
            relative w-12 h-6 rounded-full transition-colors duration-300
            ${filters.onlyOpen ? 'bg-emerald-500' : 'bg-gray-200'}
          `}
        >
          <motion.div
            animate={{ x: filters.onlyOpen ? '26px' : '2px' }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm"
          />
        </button>
      </div>

      {/* Price range */}
      <div>
        <p className="text-xs font-black text-gray-700 uppercase tracking-wider mb-3">
          Price Range
        </p>
        <div className="space-y-2">
          {PRICE_RANGES.map((range) => (
            <button
              key={range.id}
              onClick={() => onChange({ ...filters, priceRange: range.id })}
              className={`
                w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold
                transition-all duration-200
                ${filters.priceRange === range.id
                  ? 'bg-indigo-50 text-indigo-700 border-2 border-indigo-200'
                  : 'bg-gray-50 text-gray-600 border-2 border-transparent hover:bg-gray-100'
                }
              `}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {/* Apply button */}
      <Button onClick={onApply} fullWidth>
        Apply Filters
      </Button>
    </div>
  );
}