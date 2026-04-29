'use client';

/**
 * Store Orders Page
 * Manage all orders with status progression
 */

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { storesAPI } from '../../../lib/api.js';
import StoreOrderCard from '../../../components/store/OrderCard.js';
import { OrderCardSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import Tabs from '../../../components/ui/Tabs.js';

const STATUS_TABS = [
  { id: 'active',    label: '🔴 Active'    },
  { id: 'preparing', label: '👨‍🍳 Preparing' },
  { id: 'done',      label: '✅ Completed'  },
  { id: 'cancelled', label: '❌ Cancelled'  }
];

const STATUS_MAP = {
  active:    'pending,accepted',
  preparing: 'preparing,ready',
  done:      'delivered',
  cancelled: 'cancelled,refunded'
};

export default function StoreOrdersPage() {
  const [storeId,  setStoreId]  = useState(null);
  const [orders,   setOrders]   = useState([]);
  const [counts,   setCounts]   = useState({});
  const [tab,      setTab]      = useState('active');
  const [loading,  setLoading]  = useState(true);
  const [refreshing,setRefreshing]=useState(false);

  // ── Get store ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const getStore = async () => {
      const r = await storesAPI.getAll({ limit: 1 });
      if (r.ok && r.data?.stores?.[0]) {
        setStoreId(r.data.stores[0]._id);
      }
    };
    getStore();
  }, []);

  // ── Fetch orders ──────────────────────────────────────────────────────────
  const fetchOrders = useCallback(async (showRefresh = false) => {
    if (!storeId) return;
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const result = await storesAPI.getOrders(storeId, {
        status: STATUS_MAP[tab],
        limit:  20
      });

      if (result.ok && result.data) {
        setOrders(result.data.orders || []);
        setCounts(result.data.counts || {});
      }
    } catch {}
    finally { setLoading(false); setRefreshing(false); }
  }, [storeId, tab]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  // ── Auto-refresh for active orders ────────────────────────────────────────
  useEffect(() => {
    if (tab !== 'active') return;
    const interval = setInterval(() => fetchOrders(true), 30000);
    return () => clearInterval(interval);
  }, [tab, fetchOrders]);

  const handleStatusChange = (orderId, newStatus) => {
    const terminalForTab = {
      active:    ['preparing'],
      preparing: ['ready'],
      done:      [],
      cancelled: []
    };

    // If status moves out of current tab's view, remove from list
    if (!STATUS_MAP[tab].split(',').includes(newStatus)) {
      setOrders(prev => prev.filter(o => o._id !== orderId));
    } else {
      setOrders(prev => prev.map(o =>
        o._id === orderId ? { ...o, status: newStatus } : o
      ));
    }
  };

  // ── Build tabs with counts ────────────────────────────────────────────────
  const tabsWithCount = STATUS_TABS.map(t => ({
    ...t,
    label: `${t.label}${
      t.id === 'active' && counts.pending ? ` (${(counts.pending||0)+(counts.accepted||0)})` :
      t.id === 'done'   && counts.delivered ? ` (${counts.delivered})` : ''
    }`
  }));

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Orders</h1>
          <p className="text-sm text-gray-500">
            {orders.length} {tab} orders
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => fetchOrders(true)}
          disabled={refreshing}
          className="w-9 h-9 bg-white border border-gray-200 rounded-xl
                     flex items-center justify-center shadow-sm
                     hover:border-indigo-400 transition-all"
        >
          <RefreshCw size={16} className={`text-gray-600 ${refreshing ? 'animate-spin' : ''}`} />
        </motion.button>
      </div>

      {/* ── Tabs ── */}
      <Tabs
        tabs={tabsWithCount}
        activeTab={tab}
        onChange={setTab}
        variant="pill"
      />

      {/* ── Orders ── */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <OrderCardSkeleton key={i} />)}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          emoji={tab === 'active' ? '🎉' : '📦'}
          title={
            tab === 'active'    ? 'No Active Orders'    :
            tab === 'preparing' ? 'Nothing Preparing'   :
            tab === 'done'      ? 'No Completed Orders' :
                                  'No Cancelled Orders'
          }
          message={
            tab === 'active'
              ? 'New orders will appear here. Make sure your store is open!'
              : `${tab.charAt(0).toUpperCase() + tab.slice(1)} orders will show here.`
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
                onStatusChange={handleStatusChange}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}