'use client';

/**
 * Customer Search Page
 * Live debounced search across stores and products
 */

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, SlidersHorizontal, Store, Package } from 'lucide-react';
import { searchAPI } from '../../../lib/api.js';
import { useDebounce } from '../../../hooks/useDebounce.js';
import StoreCard from '../../../components/customer/StoreCard.js';
import ProductCard from '../../../components/customer/ProductCard.js';
import { StoreCardSkeleton, ProductCardSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import Tabs from '../../../components/ui/Tabs.js';
import Badge from '../../../components/ui/Badge.js';

// ─── Recent Searches ──────────────────────────────────────────────────────────
const RECENT_KEY = 'qd_recent_searches';

function getRecentSearches() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); }
  catch { return []; }
}

function saveRecentSearch(query) {
  try {
    const existing = getRecentSearches();
    const updated  = [query, ...existing.filter(q => q !== query)].slice(0, 8);
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  } catch {}
}

// ─── Popular Searches ─────────────────────────────────────────────────────────
const POPULAR = [
  'Burger', 'Biryani', 'Pizza', 'Milk', 'Eggs',
  'Paracetamol', 'Vitamins', 'Dettol', 'Courier',
  'Veg Thali', 'Paneer', 'Butter', 'Rice'
];

// ─── Main Search Page ─────────────────────────────────────────────────────────
export default function SearchPage() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  const initialQuery = searchParams.get('q') || '';

  const [query,    setQuery]    = useState(initialQuery);
  const [results,  setResults]  = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [activeTab,setActiveTab]= useState('all');
  const [recent,   setRecent]   = useState([]);
  const [category, setCategory] = useState('');

  const debouncedQuery = useDebounce(query, 400);
  const inputRef = useRef(null);

  useEffect(() => {
    setRecent(getRecentSearches());
    // Auto-focus search input
    inputRef.current?.focus();
  }, []);

  // ── Perform search ────────────────────────────────────────────────────────
  const performSearch = useCallback(async (searchQuery, cat = category) => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setResults(null);
      return;
    }

    try {
      setLoading(true);

      const params = { limit: 20 };
      if (cat) params.category = cat;

      const result = await searchAPI.search(searchQuery.trim(), params);

      if (result.ok && result.data) {
        setResults(result.data);
        saveRecentSearch(searchQuery.trim());
        setRecent(getRecentSearches());
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  }, [category]);

  // ── Debounced search trigger ──────────────────────────────────────────────
  useEffect(() => {
    performSearch(debouncedQuery);
  }, [debouncedQuery, performSearch]);

  // ── Handle suggestion click ───────────────────────────────────────────────
  const handleSuggestion = (suggestion) => {
    setQuery(suggestion);
    performSearch(suggestion);
  };

  // ── Clear search ──────────────────────────────────────────────────────────
  const clearSearch = () => {
    setQuery('');
    setResults(null);
    inputRef.current?.focus();
  };

  // ── Filter by category ────────────────────────────────────────────────────
  const handleCategoryFilter = (cat) => {
    setCategory(cat);
    if (query.trim().length >= 2) {
      performSearch(query, cat);
    }
  };

  // ── Compute tab counts ────────────────────────────────────────────────────
  const storeCnt   = results?.stores?.length   || 0;
  const productCnt = results?.products?.length || 0;

  const tabs = [
    { id: 'all',      label: `All (${storeCnt + productCnt})`  },
    { id: 'stores',   label: `Stores (${storeCnt})`            },
    { id: 'products', label: `Products (${productCnt})`        }
  ];

  // ── Filter results for active tab ─────────────────────────────────────────
  const displayStores   = (activeTab === 'all' || activeTab === 'stores')   ? results?.stores   || [] : [];
  const displayProducts = (activeTab === 'all' || activeTab === 'products') ? results?.products || [] : [];

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">

      {/* ── Search Input ── */}
      <div className="sticky top-16 z-20 bg-gray-50 pt-2 pb-1">
        <div className={`
          flex items-center gap-3 px-4 py-3.5 bg-white
          border-2 rounded-2xl shadow-sm transition-all duration-200
          border-indigo-400 ring-2 ring-indigo-100
        `}>
          <Search size={20} className="text-indigo-500 flex-shrink-0" />

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stores, products..."
            autoFocus
            className="flex-1 bg-transparent text-sm font-semibold
                       text-gray-900 placeholder-gray-400 focus:outline-none"
          />

          <AnimatePresence>
            {query && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={clearSearch}
                className="w-5 h-5 bg-gray-300 hover:bg-gray-400
                           rounded-full flex items-center justify-center
                           transition-colors flex-shrink-0"
              >
                <X size={12} className="text-white" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Category filter chips */}
        {results && (
          <div className="flex gap-2 overflow-x-auto py-2 scrollbar-hide">
            {['', 'food', 'grocery', 'pharmacy', 'courier'].map((cat) => (
              <button
                key={cat || 'all'}
                onClick={() => handleCategoryFilter(cat)}
                className={`
                  px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap
                  transition-all duration-200 flex-shrink-0
                  ${category === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-600 border border-gray-200'
                  }
                `}
              >
                {cat === ''         ? '🏠 All'      :
                 cat === 'food'     ? '🍔 Food'     :
                 cat === 'grocery'  ? '🛒 Grocery'  :
                 cat === 'pharmacy' ? '💊 Pharmacy' :
                                     '📦 Courier'   }
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── No query: show recent + popular ── */}
      {!query && (
        <div className="space-y-6">
          {/* Recent searches */}
          {recent.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
                  🕐 Recent Searches
                </h3>
                <button
                  onClick={() => {
                    localStorage.removeItem(RECENT_KEY);
                    setRecent([]);
                  }}
                  className="text-xs font-bold text-gray-400 hover:text-red-500 transition-colors"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((item) => (
                  <motion.button
                    key={item}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleSuggestion(item)}
                    className="flex items-center gap-1.5 px-3 py-2
                               bg-white border border-gray-200 rounded-xl
                               text-sm font-semibold text-gray-700
                               hover:border-indigo-300 transition-all"
                  >
                    🕐 {item}
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* Popular searches */}
          <div>
            <h3 className="text-sm font-black text-gray-900 mb-3 flex items-center gap-1.5">
              🔥 Popular Searches
            </h3>
            <div className="flex flex-wrap gap-2">
              {POPULAR.map((item, i) => (
                <motion.button
                  key={item}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.03 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSuggestion(item)}
                  className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100
                             text-indigo-700 font-bold text-xs rounded-xl
                             transition-colors duration-200"
                >
                  {item}
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Loading state ── */}
      {loading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <StoreCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* ── Search results ── */}
      {!loading && results && query && (
        <div className="space-y-4">
          {/* Result summary */}
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-600">
              {results.total > 0
                ? `${results.total} result${results.total !== 1 ? 's' : ''} for "${query}"`
                : `No results for "${query}"`
              }
            </p>
          </div>

          {/* Tabs */}
          {results.total > 0 && (
            <Tabs
              tabs={tabs}
              activeTab={activeTab}
              onChange={setActiveTab}
              variant="pill"
            />
          )}

          {/* No results */}
          {results.total === 0 && (
            <EmptyState
              emoji="🔍"
              title="No Results Found"
              message={`We couldn't find anything matching "${query}". Try a different search term.`}
              actionLabel="Clear Search"
              onAction={clearSearch}
            />
          )}

          {/* Store results */}
          {displayStores.length > 0 && (
            <div className="space-y-3">
              {activeTab !== 'stores' && (
                <h3 className="text-sm font-black text-gray-700 flex items-center gap-2">
                  <Store size={16} />
                  Stores ({storeCnt})
                </h3>
              )}
              {displayStores.map((store, i) => (
                <motion.div
                  key={store._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <StoreCard store={store} />
                </motion.div>
              ))}
            </div>
          )}

          {/* Product results */}
          {displayProducts.length > 0 && (
            <div className="space-y-3 mt-2">
              {activeTab !== 'products' && (
                <h3 className="text-sm font-black text-gray-700 flex items-center gap-2">
                  <Package size={16} />
                  Products ({productCnt})
                </h3>
              )}
              {displayProducts.map((product, i) => (
                <motion.div
                  key={product._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <ProductCard
                    product={product}
                    store={product.storeId}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}

// ─── Need useRef import ───────────────────────────────────────────────────────
import { useRef } from 'react';