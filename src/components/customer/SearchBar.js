'use client';

/**
 * Search Bar Component
 * Debounced search input with recent/popular suggestions
 */

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Clock, TrendingUp } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce.js';

const POPULAR_SEARCHES = [
  'Burger', 'Pizza', 'Biryani', 'Milk', 'Eggs',
  'Paracetamol', 'Vitamin C', 'Courier', 'Dal Tadka', 'Thali'
];

const RECENT_KEY = 'qd_recent_searches';

function getRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch { return []; }
}

function saveRecent(query) {
  try {
    const existing = getRecent();
    const updated  = [query, ...existing.filter(q => q !== query)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  } catch {}
}

export default function SearchBar({
  onSearch,
  placeholder = 'Search for food, groceries, medicines...',
  autoFocus   = false,
  showSuggestions = true,
  className   = ''
}) {
  const router  = useRouter();
  const inputRef = useRef(null);

  const [query,    setQuery]    = useState('');
  const [focused,  setFocused]  = useState(false);
  const [recent,   setRecent]   = useState([]);

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    setRecent(getRecent());
  }, []);

  // Auto-focus
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  // Debounced search callback
  useEffect(() => {
    if (debouncedQuery && onSearch) {
      onSearch(debouncedQuery);
    }
  }, [debouncedQuery, onSearch]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!query.trim()) return;

    saveRecent(query.trim());
    setRecent(getRecent());

    if (onSearch) {
      onSearch(query.trim());
    } else {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
    inputRef.current?.blur();
  };

  const handleSuggestion = (suggestion) => {
    setQuery(suggestion);
    saveRecent(suggestion);
    setRecent(getRecent());

    if (onSearch) {
      onSearch(suggestion);
    } else {
      router.push(`/search?q=${encodeURIComponent(suggestion)}`);
    }
    setFocused(false);
  };

  const clearQuery = () => {
    setQuery('');
    if (onSearch) onSearch('');
    inputRef.current?.focus();
  };

  const showDropdown = focused && showSuggestions && !query;

  return (
    <div className={`relative ${className}`}>
      {/* ── Input ── */}
      <form onSubmit={handleSubmit} className="relative">
        <div className={`
          flex items-center gap-3 px-4 py-3.5
          bg-white border-2 rounded-2xl shadow-sm
          transition-all duration-200
          ${focused
            ? 'border-indigo-400 shadow-indigo-100 shadow-md'
            : 'border-gray-200 hover:border-gray-300'
          }
        `}>
          <Search
            size={20}
            className={`flex-shrink-0 transition-colors ${
              focused ? 'text-indigo-500' : 'text-gray-400'
            }`}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 200)}
            placeholder={placeholder}
            className="flex-1 bg-transparent text-sm font-semibold
                       text-gray-900 placeholder-gray-400
                       focus:outline-none"
          />
          <AnimatePresence>
            {query && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={clearQuery}
                className="flex-shrink-0 w-5 h-5 bg-gray-300 hover:bg-gray-400
                           rounded-full flex items-center justify-center
                           transition-colors duration-200"
              >
                <X size={12} className="text-white" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </form>

      {/* ── Suggestions Dropdown ── */}
      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 mt-2 z-50
                       bg-white rounded-2xl shadow-2xl
                       border border-gray-100 overflow-hidden"
          >
            {/* Recent searches */}
            {recent.length > 0 && (
              <div className="p-3 border-b border-gray-100">
                <p className="text-xs font-black text-gray-500 uppercase
                               tracking-wider px-2 mb-2 flex items-center gap-1">
                  <Clock size={11} /> Recent
                </p>
                {recent.map((item) => (
                  <button
                    key={item}
                    onClick={() => handleSuggestion(item)}
                    className="w-full text-left px-3 py-2 text-sm font-semibold
                               text-gray-700 hover:bg-gray-50 rounded-xl
                               transition-colors flex items-center gap-2"
                  >
                    <Clock size={13} className="text-gray-400" />
                    {item}
                  </button>
                ))}
              </div>
            )}

            {/* Popular searches */}
            <div className="p-3">
              <p className="text-xs font-black text-gray-500 uppercase
                             tracking-wider px-2 mb-2 flex items-center gap-1">
                <TrendingUp size={11} /> Popular
              </p>
              <div className="flex flex-wrap gap-2 px-2">
                {POPULAR_SEARCHES.map((item) => (
                  <button
                    key={item}
                    onClick={() => handleSuggestion(item)}
                    className="px-3 py-1.5 text-xs font-bold text-indigo-700
                               bg-indigo-50 hover:bg-indigo-100
                               rounded-xl transition-colors duration-200"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}