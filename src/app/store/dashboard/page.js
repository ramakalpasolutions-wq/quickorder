'use client';

/**
 * Store Owner Dashboard
 * Shows store stats, live orders, revenue chart, low stock alerts
 */

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, Power } from 'lucide-react';
import { storesAPI } from '../../../lib/api.js';
import { useAuth } from '../../../hooks/useAuth.js';
import StoreStats from '../../../components/store/StoreStats.js';
import StoreOrderCard from '../../../components/store/OrderCard.js';
import EarningsChart from '../../../components/store/EarningsChart.js';
import InventoryAlert from '../../../components/store/InventoryAlert.js';
import Switch from '../../../components/ui/Switch.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import { OrderCardSkeleton } from '../../../components/ui/Skeleton.js';
import toast from 'react-hot-toast';

export default function StoreDashboardPage() {
  const { user } = useAuth();

  const [store,      setStore]      = useState(null);
  const [products,   setProducts]   = useState([]);
  const [orders,     setOrders]     = useState([]);
  const [stats,      setStats]      = useState(null);
  const [isOpen,     setIsOpen]     = useState(false);
  const [loading,    setLoading]    = useState(true);
  const [ordLoading, setOrdLoading] = useState(true);
  const [toggling,   setToggling]   = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // ── Fetch store data ──────────────────────────────────────────────────────
  const fetchStore = useCallback(async () => {
    try {
      setLoading(true);
      // Get stores owned by this user
      const result = await storesAPI.getAll({ limit: 1 });
      if (result.ok && result.data?.stores?.length > 0) {
        const s = result.data.stores[0];
        setStore(s);
        setIsOpen(s.isOpen);

        // Fetch products for inventory alerts
        const pResult = await storesAPI.getProducts(s._id, { available: 'true' });
        if (pResult.ok) setProducts(pResult.data?.products || []);

        // Build stats
        setStats({
          todayOrders:  s.totalOrders  || 0,
          todayRevenue: s.totalRevenue || 0,
          rating:       s.rating?.toFixed(1),
          avgPrepTime:  s.avgPrepTime  || 20
        });
      }
    } catch (err) {
      console.error('fetchStore error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Fetch live orders ─────────────────────────────────────────────────────
  const fetchLiveOrders = useCallback(async (storeId) => {
    if (!storeId) return;
    try {
      setOrdLoading(true);
      const result = await storesAPI.getOrders(storeId, {
        status: 'pending,accepted,preparing,ready',
        limit:  10
      });
      if (result.ok) {
        setOrders(result.data?.orders || []);
      }
    } catch {}
    finally { setOrdLoading(false); }
  }, []);

  useEffect(() => { fetchStore(); }, [fetchStore]);
  useEffect(() => {
    if (store?._id) fetchLiveOrders(store._id);
  }, [store, fetchLiveOrders]);

  // ── Auto-refresh orders every 30s ────────────────────────────────────────
  useEffect(() => {
    if (!store?._id) return;
    const interval = setInterval(() => fetchLiveOrders(store._id), 30000);
    return () => clearInterval(interval);
  }, [store, fetchLiveOrders]);

  // ── Toggle store open/closed ──────────────────────────────────────────────
  const toggleStore = async (val) => {
    if (!store?._id) return;
    try {
      setToggling(true);
      const result = await storesAPI.update(store._id, { isOpen: val });
      if (result.ok) {
        setIsOpen(val);
        toast.success(val ? '🟢 Store is now OPEN!' : '🔴 Store is now CLOSED');
      } else {
        toast.error('Failed to update store status');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setToggling(false);
    }
  };

  // ── Handle order status change ────────────────────────────────────────────
  const handleOrderStatusChange = (orderId, newStatus) => {
    if (['cancelled', 'ready'].includes(newStatus)) {
      // Remove from live orders if no longer active
      if (newStatus === 'ready') {
        setOrders(prev => prev.filter(o => o._id !== orderId));
      }
    } else {
      setOrders(prev => prev.map(o =>
        o._id === orderId ? { ...o, status: newStatus } : o
      ));
    }
  };

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">
            {store?.name || 'Store Dashboard'}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5 capitalize">
            {store?.category} · {store?.city}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Refresh button */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setRefreshing(true);
              fetchLiveOrders(store?._id).finally(() => setRefreshing(false));
            }}
            disabled={refreshing}
            className="w-9 h-9 bg-white border border-gray-200 rounded-xl
                       flex items-center justify-center text-gray-600
                       hover:border-indigo-400 transition-all shadow-sm"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          </motion.button>

          {/* Open/Closed toggle */}
          <div className={`
            flex items-center gap-3 px-4 py-2.5 rounded-2xl
            border-2 transition-all duration-300
            ${isOpen
              ? 'bg-emerald-50 border-emerald-300'
              : 'bg-gray-50 border-gray-200'
            }
          `}>
            <Power
              size={18}
              className={isOpen ? 'text-emerald-600' : 'text-gray-400'}
            />
            <span className={`font-black text-sm ${
              isOpen ? 'text-emerald-700' : 'text-gray-500'
            }`}>
              {toggling ? 'Updating...' : isOpen ? 'OPEN' : 'CLOSED'}
            </span>
            <Switch
              checked={isOpen}
              onChange={toggleStore}
              disabled={toggling || loading}
              color="emerald"
              size="sm"
            />
          </div>
        </div>
      </div>

      {/* ── Store Stats ── */}
      <StoreStats stats={stats} loading={loading} />

      {/* ── Low stock alerts ── */}
      {!loading && products.length > 0 && (
        <InventoryAlert products={products} storeId={store?._id} />
      )}

      {/* ── Live Orders ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black text-gray-900">
            🔴 Live Orders
            {orders.length > 0 && (
              <span className="ml-2 text-sm font-black text-white
                               bg-red-500 px-2.5 py-0.5 rounded-full
                               animate-pulse">
                {orders.length}
              </span>
            )}
          </h2>
        </div>

        {ordLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <OrderCardSkeleton key={i} />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            emoji="🎉"
            title="No Pending Orders"
            message={
              isOpen
                ? 'All caught up! New orders will appear here in real-time.'
                : 'Store is closed. Open it to start receiving orders.'
            }
          />
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            <AnimatePresence>
              {orders.map((order) => (
                <StoreOrderCard
                  key={order._id}
                  order={order}
                  onStatusChange={handleOrderStatusChange}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* ── Earnings Chart ── */}
      <EarningsChart />

    </div>
  );
}