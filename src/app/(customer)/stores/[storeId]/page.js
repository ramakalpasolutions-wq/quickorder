'use client';

/**
 * Store Detail Page
 * Shows store info, products grouped by category,
 * with sticky cart bar when items are added
 */

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Star, Clock, Bike, ChevronLeft, Heart,
  Phone, MapPin, Info, ShoppingCart, ChevronRight
} from 'lucide-react';
import { storesAPI } from '../../../../lib/api.js';
import { useCart } from '../../../../hooks/useCart.js';
import ProductGrid from '../../../../components/customer/ProductGrid.js';
import { StatusBadge } from '../../../../components/ui/Badge.js';
import { PageLoader } from '../../../../components/ui/Loader.js';
import { formatPrice } from '../../../../lib/helpers.js';
import Link from 'next/link';

export default function StoreDetailPage() {
  const { storeId } = useParams();
  const router      = useRouter();
  const { itemCount, total, storeId: cartStoreId } = useCart();

  const [store,     setStore]    = useState(null);
  const [products,  setProducts] = useState([]);
  const [loading,   setLoading]  = useState(true);
  const [isSaved,   setIsSaved]  = useState(false);
  const [showInfo,  setShowInfo] = useState(false);
  const [error,     setError]    = useState(null);

  // ── Fetch store + products ────────────────────────────────────────────────
  const fetchStore = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [storeResult, productsResult] = await Promise.all([
        storesAPI.getById(storeId),
        storesAPI.getProducts(storeId, { available: 'true' })
      ]);

      if (storeResult.ok && storeResult.data) {
        setStore(storeResult.data);
      } else {
        setError('Store not found');
      }

      if (productsResult.ok && productsResult.data) {
        setProducts(productsResult.data.products || []);
      }
    } catch (err) {
      setError('Failed to load store');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => { fetchStore(); }, [fetchStore]);

  if (loading) return <PageLoader text="Loading store..." />;

  if (error || !store) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <p className="text-5xl mb-4">🏪</p>
        <h2 className="text-xl font-black text-gray-900 mb-2">Store Not Found</h2>
        <p className="text-gray-500 mb-6">{error || 'This store does not exist.'}</p>
        <button
          onClick={() => router.back()}
          className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-2xl"
        >
          Go Back
        </button>
      </div>
    );
  }

  // Check if this store's items are in cart
  const hasCartItems    = itemCount > 0 && cartStoreId === store._id?.toString();
  const categoryEmoji   = { food: '🍔', grocery: '🛒', pharmacy: '💊', courier: '📦' };

  return (
    <div className="max-w-2xl mx-auto pb-32">

      {/* ── Hero Cover ── */}
      <div className="relative">
        {/* Back button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => router.back()}
          className="absolute top-4 left-4 z-20
                     w-10 h-10 bg-white/90 backdrop-blur-sm
                     rounded-xl flex items-center justify-center
                     shadow-md"
        >
          <ChevronLeft size={20} className="text-gray-700" />
        </motion.button>

        {/* Save button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsSaved(!isSaved)}
          className="absolute top-4 right-4 z-20
                     w-10 h-10 bg-white/90 backdrop-blur-sm
                     rounded-xl flex items-center justify-center
                     shadow-md"
        >
          <Heart
            size={20}
            className={isSaved ? 'fill-red-500 text-red-500' : 'text-gray-500'}
          />
        </motion.button>

        {/* Cover image / placeholder */}
        <div className={`
          h-48 flex items-center justify-center text-8xl
          bg-gradient-to-br
          ${store.category === 'food'     ? 'from-orange-100 to-red-100'    : ''}
          ${store.category === 'grocery'  ? 'from-emerald-100 to-green-100' : ''}
          ${store.category === 'pharmacy' ? 'from-blue-100 to-cyan-100'     : ''}
          ${store.category === 'courier'  ? 'from-purple-100 to-violet-100' : ''}
        `}>
          <motion.span
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            {categoryEmoji[store.category] || '🏪'}
          </motion.span>
        </div>

        {/* Store status badge */}
        <div className="absolute bottom-4 right-4">
          <span className={`
            px-3 py-1.5 rounded-full text-xs font-black text-white
            ${store.isOpen ? 'bg-emerald-500' : 'bg-gray-500'}
          `}>
            {store.isOpen ? '🟢 Open' : '🔴 Closed'}
          </span>
        </div>
      </div>

      {/* ── Store Info ── */}
      <div className="px-4 py-4 bg-white border-b border-gray-100">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <h1 className="text-2xl font-black text-gray-900">{store.name}</h1>
            {store.description && (
              <p className="text-sm text-gray-500 mt-1 leading-relaxed line-clamp-2">
                {store.description}
              </p>
            )}
          </div>

          {/* Info toggle */}
          <button
            onClick={() => setShowInfo(!showInfo)}
            className="w-9 h-9 bg-gray-100 rounded-xl flex items-center
                       justify-center text-gray-500 flex-shrink-0"
          >
            <Info size={18} />
          </button>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1">
            <Star size={14} className="text-amber-400 fill-amber-400" />
            <span className="font-black text-gray-900">{store.rating}</span>
            <span className="text-gray-400">({store.totalRatings})</span>
          </div>
          <span className="text-gray-200">•</span>
          <div className="flex items-center gap-1 text-gray-600">
            <Clock size={14} className="text-gray-400" />
            <span className="font-semibold">{store.avgPrepTime} min</span>
          </div>
          <span className="text-gray-200">•</span>
          <div className="flex items-center gap-1 text-gray-600">
            <Bike size={14} className="text-gray-400" />
            <span className="font-semibold">₹{store.deliveryFee} delivery</span>
          </div>
        </div>

        {/* Min order */}
        {store.minOrderAmount > 0 && (
          <p className="text-xs text-gray-500 mt-2">
            Minimum order: ₹{store.minOrderAmount}
          </p>
        )}

        {/* Tags */}
        {store.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {store.tags.slice(0, 5).map(tag => (
              <span key={tag}
                    className="text-xs text-gray-500 bg-gray-100
                               px-2 py-0.5 rounded-full">
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Expandable info */}
        <AnimatePresence>
          {showInfo && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-4 mt-4 border-t border-gray-100 space-y-3">
                {store.address && (
                  <div className="flex items-start gap-2 text-sm text-gray-600">
                    <MapPin size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
                    <span>{store.address}</span>
                  </div>
                )}
                {store.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone size={14} className="text-gray-400" />
                    <a href={`tel:${store.phone}`} className="text-indigo-600 font-semibold">
                      {store.phone}
                    </a>
                  </div>
                )}
                {store.workingHours && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock size={14} className="text-gray-400" />
                    <span>
                      {store.workingHours.opening} – {store.workingHours.closing}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Products ── */}
      <div className="px-4 pt-4">
        {!store.isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-4 p-4 bg-gray-100 border border-gray-200
                       rounded-2xl flex items-center gap-3"
          >
            <span className="text-2xl">🔴</span>
            <div>
              <p className="font-black text-gray-900 text-sm">Store is Closed</p>
              <p className="text-xs text-gray-500">
                Opens at {store.workingHours?.opening || '08:00'}
              </p>
            </div>
          </motion.div>
        )}

        <ProductGrid
          products={products}
          store={store}
          loading={loading}
        />
      </div>

      {/* ── Sticky Cart Bar ── */}
      <AnimatePresence>
        {hasCartItems && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0,   opacity: 1 }}
            exit={{ y: 100,    opacity: 0 }}
            transition={{ type: 'spring', damping: 20 }}
            className="fixed bottom-16 sm:bottom-4 left-0 right-0 z-30 px-4"
          >
            <div className="max-w-2xl mx-auto">
              <Link href="/cart">
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center justify-between
                             bg-gradient-to-r from-indigo-600 to-purple-600
                             text-white rounded-2xl px-5 py-4
                             shadow-xl shadow-indigo-300 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-white/20 rounded-xl
                                    flex items-center justify-center">
                      <ShoppingCart size={18} />
                    </div>
                    <div>
                      <p className="font-black text-sm">
                        {itemCount} item{itemCount !== 1 ? 's' : ''} in cart
                      </p>
                      <p className="text-indigo-200 text-xs">
                        From {store.name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-lg">{formatPrice(total)}</span>
                    <ChevronRight size={18} />
                  </div>
                </motion.div>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}