'use client';

/**
 * Stores List Page
 * Shows all stores with filtering, sorting, and search
 */

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import { storesAPI } from '../../../lib/api.js';
import StoreCard from '../../../components/customer/StoreCard.js';
import SearchBar from '../../../components/customer/SearchBar.js';
import { StoreCardSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import { BottomSheet } from '../../../components/ui/Modal.js';
import FilterPanel from '../../../components/customer/FilterPanel.js';

// ─── Category config ──────────────────────────────────────────────────────────
const CATEGORIES = [
  { id: 'all',      label: 'All',      emoji: '🏠' },
  { id: 'food',     label: 'Food',     emoji: '🍔' },
  { id: 'grocery',  label: 'Grocery',  emoji: '🛒' },
  { id: 'pharmacy', label: 'Pharmacy', emoji: '💊' },
  { id: 'courier',  label: 'Courier',  emoji: '📦' }
];

const SORT_OPTIONS = [
  { id: 'rating',      label: '⭐ Rating'           },
  { id: 'deliveryFee', label: '🚴 Delivery Fee'      },
  { id: 'prepTime',    label: '⚡ Fastest First'     },
  { id: 'popular',     label: '🔥 Most Popular'      }
];

export default function StoresPage() {
  const searchParams = useSearchParams();
  const initialCat   = searchParams.get('category') || 'all';
  const featured     = searchParams.get('featured') === 'true';

  const [stores,       setStores]       = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [category,     setCategory]     = useState(initialCat);
  const [sortBy,       setSortBy]       = useState('rating');
  const [search,       setSearch]       = useState('');
  const [filterOpen,   setFilterOpen]   = useState(false);
  const [onlyOpen,     setOnlyOpen]     = useState(false);
  const [page,         setPage]         = useState(1);
  const [hasMore,      setHasMore]      = useState(true);
  const [loadingMore,  setLoadingMore]  = useState(false);

  const [filters, setFilters] = useState({
    sortBy:     'rating',
    onlyOpen:   false,
    priceRange: 'all'
  });

  // ── Fetch stores ──────────────────────────────────────────────────────────
  const fetchStores = useCallback(async (reset = true) => {
    try {
      if (reset) { setLoading(true); setPage(1); }
      else setLoadingMore(true);

      const currentPage = reset ? 1 : page + 1;
      const params      = {
        limit:  12,
        page:   currentPage,
        sortBy: filters.sortBy
      };

      if (category !== 'all')   params.category = category;
      if (onlyOpen)             params.isOpen   = 'true';
      if (featured)             params.featured = 'true';
      if (search.trim())        params.search   = search.trim();

      const result = await storesAPI.getAll(params);

      if (result.ok && result.data) {
        const newStores = result.data.stores || [];

        if (reset) {
          setStores(newStores);
        } else {
          setStores(prev => [...prev, ...newStores]);
          setPage(currentPage);
        }

        // Check if more pages exist
        const meta = result.data.pagination;
        setHasMore(meta ? currentPage < meta.totalPages : false);
      }
    } catch (error) {
      console.error('fetchStores error:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [category, filters.sortBy, onlyOpen, featured, search, page]);

  useEffect(() => { fetchStores(true); }, [category, filters.sortBy, onlyOpen, featured]);

  const handleSearch = (q) => {
    setSearch(q);
    // Debounced search handled by effect
  };

  // ── Apply filters from filter panel ──────────────────────────────────────
  const applyFilters = (newFilters) => {
    setFilters(newFilters);
    setSortBy(newFilters.sortBy);
    setOnlyOpen(newFilters.onlyOpen);
    setFilterOpen(false);
    fetchStores(true);
  };

  // ── Header text ───────────────────────────────────────────────────────────
  const headerText = featured      ? '⭐ Featured Stores' :
                     category !== 'all' ? `${CATEGORIES.find(c => c.id === category)?.emoji} ${CATEGORIES.find(c => c.id === category)?.label} Stores` :
                                          'All Stores';

  return (
    <div className="max-w-4xl mx-auto px-4 py-4">

      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-black text-gray-900">{headerText}</h1>

        <div className="flex items-center gap-2">
          {/* Sort dropdown */}
          <div className="relative">
            <select
              value={filters.sortBy}
              onChange={(e) => {
                setFilters(prev => ({ ...prev, sortBy: e.target.value }));
              }}
              className="appearance-none pl-3 pr-8 py-2 text-xs font-bold
                         rounded-xl border-2 border-gray-200 bg-white
                         text-gray-700 cursor-pointer focus:outline-none
                         focus:border-indigo-400 transition-all"
            >
              {SORT_OPTIONS.map(opt => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
            <ChevronDown size={12}
              className="absolute right-2.5 top-1/2 -translate-y-1/2
                         text-gray-400 pointer-events-none" />
          </div>

          {/* Filter button */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setFilterOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2
                       bg-white border-2 border-gray-200 rounded-xl
                       text-xs font-bold text-gray-700
                       hover:border-indigo-400 transition-all"
          >
            <SlidersHorizontal size={14} />
            Filters
          </motion.button>
        </div>
      </div>

      {/* ── Search ── */}
      <div className="mb-4">
        <SearchBar
          onSearch={handleSearch}
          placeholder="Search stores..."
        />
      </div>

      {/* ── Category tabs ── */}
      <div className="flex gap-2 overflow-x-auto pb-1 mb-5 -mx-4 px-4 scrollbar-hide">
        {CATEGORIES.map((cat) => (
          <motion.button
            key={cat.id}
            whileTap={{ scale: 0.95 }}
            onClick={() => setCategory(cat.id)}
            className={`
              flex-shrink-0 flex items-center gap-1.5
              px-4 py-2 rounded-xl text-sm font-bold
              transition-all duration-200
              ${category === cat.id
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
              }
            `}
          >
            <span>{cat.emoji}</span>
            <span>{cat.label}</span>
          </motion.button>
        ))}
      </div>

      {/* ── Active filters badges ── */}
      <AnimatePresence>
        {(onlyOpen || search) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-wrap gap-2 mb-4"
          >
            {onlyOpen && (
              <span className="flex items-center gap-1.5 px-3 py-1.5
                               bg-emerald-100 text-emerald-700 text-xs font-bold
                               rounded-full">
                🟢 Open Now
                <button onClick={() => setOnlyOpen(false)}>
                  <X size={12} />
                </button>
              </span>
            )}
            {search && (
              <span className="flex items-center gap-1.5 px-3 py-1.5
                               bg-indigo-100 text-indigo-700 text-xs font-bold
                               rounded-full">
                🔍 {search}
                <button onClick={() => setSearch('')}>
                  <X size={12} />
                </button>
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Store Grid ── */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <StoreCardSkeleton key={i} />
          ))}
        </div>
      ) : stores.length === 0 ? (
        <EmptyState
          emoji="🏪"
          title="No Stores Found"
          message={
            category !== 'all'
              ? `No ${category} stores available in your area.`
              : 'No stores available right now. Check back later!'
          }
          actionLabel="Reset Filters"
          onAction={() => { setCategory('all'); setOnlyOpen(false); setSearch(''); }}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {stores.map((store, i) => (
              <motion.div
                key={store._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.05, 0.3) }}
              >
                <StoreCard store={store} />
              </motion.div>
            ))}
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="flex justify-center mt-6">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => fetchStores(false)}
                disabled={loadingMore}
                className="px-8 py-3 bg-white border-2 border-gray-200
                           rounded-2xl text-sm font-bold text-gray-700
                           hover:border-indigo-400 transition-all
                           disabled:opacity-60"
              >
                {loadingMore ? '⏳ Loading...' : 'Load More Stores'}
              </motion.button>
            </div>
          )}
        </>
      )}

      {/* ── Filter Bottom Sheet ── */}
      <BottomSheet
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filter Stores"
      >
        <FilterPanel
          filters={filters}
          onChange={setFilters}
          onClear={() => {
            setFilters({ sortBy: 'rating', onlyOpen: false, priceRange: 'all' });
            setOnlyOpen(false);
            setFilterOpen(false);
          }}
          onApply={applyFilters}
        />
      </BottomSheet>
    </div>
  );
}