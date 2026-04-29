'use client';

/**
 * Product Grid Component
 * Groups products by category with sticky category tabs
 */

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import ProductCard from './ProductCard.js';
import { ProductCardSkeleton } from '../ui/Skeleton.js';
import EmptyState from '../ui/EmptyState.js';

export default function ProductGrid({ products = [], store, loading = false }) {
  const [activeCategory, setActiveCategory] = useState('all');
  const categoryRefs = useRef({});

  // ── Group by category ─────────────────────────────────────────────────────
  const grouped = products.reduce((acc, product) => {
    const cat = product.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(product);
    return acc;
  }, {});

  const categories = ['all', ...Object.keys(grouped)];

  // ── Scroll to category section ────────────────────────────────────────────
  const scrollToCategory = (cat) => {
    setActiveCategory(cat);
    if (cat !== 'all' && categoryRefs.current[cat]) {
      categoryRefs.current[cat].scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const filteredGrouped = activeCategory === 'all'
    ? grouped
    : { [activeCategory]: grouped[activeCategory] || [] };

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        emoji="🥡"
        title="No Products Available"
        message="This store hasn't added products yet."
      />
    );
  }

  return (
    <div>
      {/* ── Category Tabs ── */}
      {Object.keys(grouped).length > 1 && (
        <div className="sticky top-16 z-20 bg-white/95 backdrop-blur-sm
                        -mx-4 px-4 py-3 mb-4 border-b border-gray-100
                        overflow-x-auto scrollbar-hide">
          <div className="flex gap-2 min-w-max">
            {categories.map((cat) => (
              <motion.button
                key={cat}
                whileTap={{ scale: 0.95 }}
                onClick={() => scrollToCategory(cat)}
                className={`
                  px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap
                  transition-all duration-200
                  ${activeCategory === cat
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }
                `}
              >
                {cat === 'all' ? '🍽️ All Items' : cat}
                <span className={`ml-1.5 text-xs font-black
                  ${activeCategory === cat ? 'text-indigo-200' : 'text-gray-400'}`}>
                  ({cat === 'all' ? products.length : grouped[cat]?.length || 0})
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* ── Product Sections ── */}
      <div className="space-y-8">
        {Object.entries(filteredGrouped).map(([category, categoryProducts]) => (
          <motion.div
            key={category}
            ref={(el) => { if (el) categoryRefs.current[category] = el; }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {/* Category header */}
            <div className="flex items-center gap-3 mb-4">
              <h3 className="text-lg font-black text-gray-900 capitalize">
                {category}
              </h3>
              <span className="text-xs font-bold text-gray-400 bg-gray-100
                               px-2 py-0.5 rounded-full">
                {categoryProducts.length} items
              </span>
            </div>

            {/* Products */}
            <div className="space-y-3">
              {categoryProducts.map((product) => (
                <ProductCard key={product._id} product={product} store={store} />
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}