'use client';

/**
 * Customer Home Page
 * Fixed: useCallback dependencies causing infinite re-fetch loop
 * Fixed: location passed as stable coords, not object reference
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, ChevronDown, Bell, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '../../../hooks/useAuth.js';
import { useCart } from '../../../hooks/useCart.js';
import { storesAPI, ordersAPI } from '../../../lib/api.js';
import BannerSlider from '../../../components/customer/BannerSlider.js';
import StoreCard from '../../../components/customer/StoreCard.js';
import SearchBar from '../../../components/customer/SearchBar.js';
import { StoreCardSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';

// ─── Category tabs config ─────────────────────────────────────────────────────
const CATEGORY_TABS = [
  { id: 'all',      label: '🏠 All'      },
  { id: 'food',     label: '🍔 Food'     },
  { id: 'grocery',  label: '🛒 Grocery'  },
  { id: 'pharmacy', label: '💊 Pharmacy' },
  { id: 'courier',  label: '📦 Courier'  }
];

// ─── Quick category grid ──────────────────────────────────────────────────────
function QuickCategories({ onSelect, active }) {
  const cats = [
    { id: 'food',     emoji: '🍔', label: 'Food',     color: 'bg-orange-100 text-orange-700'  },
    { id: 'grocery',  emoji: '🛒', label: 'Grocery',  color: 'bg-emerald-100 text-emerald-700' },
    { id: 'pharmacy', emoji: '💊', label: 'Pharmacy', color: 'bg-blue-100 text-blue-700'      },
    { id: 'courier',  emoji: '📦', label: 'Courier',  color: 'bg-purple-100 text-purple-700'  }
  ];

  return (
    <div className="grid grid-cols-4 gap-3">
      {cats.map((cat, i) => (
        <motion.button
          key={cat.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onSelect(cat.id === active ? 'all' : cat.id)}
          className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl transition-all duration-200 ${
            active === cat.id
              ? 'ring-2 ring-indigo-500 shadow-md bg-white'
              : 'bg-white hover:shadow-sm'
          }`}
        >
          <div className={`w-12 h-12 ${cat.color} rounded-xl flex items-center justify-center text-2xl`}>
            {cat.emoji}
          </div>
          <span className="text-xs font-bold text-gray-700">{cat.label}</span>
        </motion.button>
      ))}
    </div>
  );
}

// ─── Active order banner ──────────────────────────────────────────────────────
function ActiveOrderBanner({ order }) {
  const router = useRouter();

  const statusInfo = {
    pending:          { emoji: '⏳', text: 'Order placed, waiting for store...' },
    accepted:         { emoji: '✅', text: 'Store accepted your order'          },
    preparing:        { emoji: '👨‍🍳', text: 'Your order is being prepared'       },
    ready:            { emoji: '📦', text: 'Order ready, finding a rider'       },
    rider_assigned:   { emoji: '🏍️', text: 'Rider is heading to the store'     },
    picked_up:        { emoji: '🛵', text: 'Order picked up by rider'           },
    out_for_delivery: { emoji: '🚀', text: 'On the way to you!'                }
  };

  const info = statusInfo[order.status] || statusInfo.pending;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => router.push(`/tracking/${order._id}`)}
      className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-4 cursor-pointer shadow-lg shadow-indigo-200"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.span
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="text-2xl"
          >
            {info.emoji}
          </motion.span>
          <div>
            <p className="text-xs text-indigo-200 font-bold uppercase tracking-wide">Active Order</p>
            <p className="text-white font-black text-sm">{info.text}</p>
            <p className="text-indigo-200 text-xs mt-0.5">#{order.orderNumber}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-white/80 text-xs font-bold">Track</span>
          <ChevronRight size={16} className="text-white/80" />
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Home Page ───────────────────────────────────────────────────────────
export default function CustomerHomePage() {
  const { user }         = useAuth();
  const { itemCount }    = useCart();
  const router           = useRouter();

  // ── State ──────────────────────────────────────────────────────────────────
  const [stores,          setStores]          = useState([]);
  const [featuredStores,  setFeaturedStores]  = useState([]);
  const [activeCategory,  setActiveCategory]  = useState('all');
  const [activeOrder,     setActiveOrder]     = useState(null);
  const [loading,         setLoading]         = useState(true);
  const [locationLabel,   setLocationLabel]   = useState('Bangalore');

  // ── Use refs to prevent stale closure & infinite loops ────────────────────
  // Store the last-fetched category so we don't re-fetch on unrelated renders
  const fetchedCategoryRef = useRef(null);
  const isFetchingRef      = useRef(false);

  // ── Greeting ──────────────────────────────────────────────────────────────
  const hour     = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  // ── Fetch stores (stable — no changing deps in body) ──────────────────────
  const fetchStores = useCallback(async (category) => {
    // Prevent concurrent fetches
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    try {
      setLoading(true);

      const params = { limit: 20, sortBy: 'rating' };
      if (category && category !== 'all') params.category = category;

      // Use default Bangalore coords — no useLocation to avoid
      // re-render loop when location object reference changes
      params.lat    = 12.9716;
      params.lng    = 77.5946;
      params.radius = 10;

      const result = await storesAPI.getAll(params);

      if (result.ok && result.data) {
        const allStores = result.data.stores || [];
        setStores(allStores);
        setFeaturedStores(allStores.filter(s => s.isFeatured).slice(0, 6));
      }

      // Track what we fetched so we don't refetch same category
      fetchedCategoryRef.current = category;

    } catch (err) {
      console.error('fetchStores error:', err);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, []); // ← empty deps: function never changes

  // ── Fetch active order (once on mount) ───────────────────────────────────
  const fetchActiveOrder = useCallback(async () => {
    try {
      const result = await ordersAPI.getAll({
        status: 'pending,accepted,preparing,ready,rider_assigned,picked_up,out_for_delivery',
        limit:  1
      });
      if (result.ok && result.data?.orders?.length > 0) {
        setActiveOrder(result.data.orders[0]);
      }
    } catch (err) {
      console.error('fetchActiveOrder error:', err);
    }
  }, []); // ← empty deps: function never changes

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    fetchStores('all');
    fetchActiveOrder();
  }, []); // ← runs ONCE on mount only

  // ── Category change ───────────────────────────────────────────────────────
  // Only refetch if category actually changed
  const handleCategoryChange = useCallback((newCategory) => {
    setActiveCategory(newCategory);
    // Only fetch if different from last fetched category
    if (fetchedCategoryRef.current !== newCategory) {
      fetchStores(newCategory);
    }
  }, [fetchStores]);

  // ── Search redirect ───────────────────────────────────────────────────────
  const handleSearch = useCallback((q) => {
    if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  }, [router]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-6">

      {/* ── Header: Location + Greeting ── */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-gray-500 font-medium">
            {greeting}, {user?.name?.split(' ')[0] || 'there'}! 👋
          </p>
          <button className="flex items-center gap-1.5 mt-1 group">
            <MapPin size={16} className="text-indigo-500 flex-shrink-0" />
            <span className="font-black text-gray-900 text-lg leading-tight">{locationLabel}</span>
            <ChevronDown size={16} className="text-gray-400 group-hover:text-gray-600 transition-colors mt-0.5" />
          </button>
        </div>

        {/* Notification bell */}
        <Link href="/orders">
          <motion.div
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="relative w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm border border-gray-100"
          >
            <Bell size={20} className="text-gray-600" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-black rounded-full flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </motion.div>
        </Link>
      </div>

      {/* ── Search Bar ── */}
      <SearchBar
        onSearch={handleSearch}
        placeholder="Search food, groceries, medicines..."
      />

      {/* ── Active Order Banner ── */}
      <AnimatePresence>
        {activeOrder && <ActiveOrderBanner order={activeOrder} />}
      </AnimatePresence>

      {/* ── Promo Banners ── */}
      <BannerSlider autoPlay interval={5000} />

      {/* ── Quick Categories ── */}
      <div>
        <h2 className="text-lg font-black text-gray-900 mb-4">What do you need?</h2>
        <QuickCategories
          onSelect={handleCategoryChange}
          active={activeCategory !== 'all' ? activeCategory : null}
        />
      </div>

      {/* ── Featured Stores ── */}
      {!loading && featuredStores.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-gray-900">⭐ Featured</h2>
            <Link href="/stores?featured=true">
              <span className="text-sm font-bold text-indigo-600 flex items-center gap-1">
                See all <ChevronRight size={14} />
              </span>
            </Link>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
            {featuredStores.map((store) => (
              <div key={store._id} className="flex-shrink-0 w-48">
                <StoreCard store={store} variant="compact" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── All Stores with category filter tabs ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black text-gray-900">
            {activeCategory === 'all'
              ? 'All Stores'
              : `${activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1)} Stores`}
          </h2>
          {stores.length > 0 && (
            <span className="text-xs text-gray-400 font-medium">{stores.length} stores</span>
          )}
        </div>

        {/* Category filter tabs */}
        <div className="overflow-x-auto -mx-4 px-4 mb-4 scrollbar-hide">
          <div className="flex gap-2 min-w-max">
            {CATEGORY_TABS.map((tab) => (
              <motion.button
                key={tab.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleCategoryChange(tab.id)}
                className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all duration-200 ${
                  activeCategory === tab.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Store grid */}
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <StoreCardSkeleton key={i} />
            ))}
          </div>
        ) : stores.length > 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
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
          </motion.div>
        ) : (
          <EmptyState
            emoji="🏪"
            title="No Stores Found"
            message={activeCategory === 'all'
              ? 'No stores available in your area yet.'
              : `No ${activeCategory} stores available right now.`
            }
            actionLabel="Browse All"
            onAction={() => handleCategoryChange('all')}
          />
        )}
      </div>

    </div>
  );
}