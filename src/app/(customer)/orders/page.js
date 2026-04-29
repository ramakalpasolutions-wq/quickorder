'use client';

/**
 * Order History Page
 * Shows all orders with tabs: Active, Past, Cancelled
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ordersAPI } from '../../../lib/api.js';
import OrderCard from '../../../components/customer/OrderCard.js';
import { OrderCardSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import Tabs from '../../../components/ui/Tabs.js';
import toast from 'react-hot-toast';

const TABS = [
  { id: 'active',    label: '🔄 Active'    },
  { id: 'past',      label: '✅ Past'      },
  { id: 'cancelled', label: '❌ Cancelled' }
];

const STATUS_GROUPS = {
  active:    'pending,accepted,preparing,ready,rider_assigned,picked_up,out_for_delivery',
  past:      'delivered',
  cancelled: 'cancelled,refunded'
};

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState('active');
  const [orders,    setOrders]    = useState({ active: [], past: [], cancelled: [] });
  const [loading,   setLoading]   = useState(true);
  const [cancelling,setCancelling]= useState(null);

  // ── Fetch orders for active tab ───────────────────────────────────────────
  useEffect(() => {
    fetchOrders(activeTab);
  }, [activeTab]);

  const fetchOrders = async (tab) => {
    try {
      setLoading(true);
      const result = await ordersAPI.getAll({
        status: STATUS_GROUPS[tab],
        limit:  20
      });

      if (result.ok && result.data) {
        setOrders(prev => ({
          ...prev,
          [tab]: result.data.orders || []
        }));
      }
    } catch (error) {
      console.error('fetchOrders error:', error);
    } finally {
      setLoading(false);
    }
  };

  // ── Cancel order ──────────────────────────────────────────────────────────
  const handleCancel = async (orderId) => {
    const reason = window.prompt('Reason for cancellation (optional):') || 'Customer cancelled';

    try {
      setCancelling(orderId);
      const result = await ordersAPI.cancel(orderId, reason);

      if (result.ok) {
        toast.success('Order cancelled');
        // Move from active to cancelled
        const cancelledOrder = orders.active.find(o => o._id === orderId);
        if (cancelledOrder) {
          setOrders(prev => ({
            ...prev,
            active:    prev.active.filter(o => o._id !== orderId),
            cancelled: [{ ...cancelledOrder, status: 'cancelled' }, ...prev.cancelled]
          }));
        }
      } else {
        toast.error(result.message || 'Failed to cancel');
      }
    } catch {
      toast.error('Failed to cancel order');
    } finally {
      setCancelling(null);
    }
  };

  // ── Reorder ───────────────────────────────────────────────────────────────
  const handleReorder = (order) => {
    // Navigate to store page
    window.location.href = `/stores/${order.storeId?._id || order.storeId}`;
  };

  const currentOrders = orders[activeTab] || [];

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-5">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-gray-900">My Orders</h1>
        <p className="text-sm text-gray-500 mt-0.5">Track and manage your orders</p>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={TABS}
        activeTab={activeTab}
        onChange={setActiveTab}
        variant="pill"
      />

      {/* Orders list */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <OrderCardSkeleton key={i} />
          ))}
        </div>
      ) : currentOrders.length === 0 ? (
        <EmptyState
          emoji={activeTab === 'active' ? '🛵' : activeTab === 'past' ? '📦' : '❌'}
          title={
            activeTab === 'active'    ? 'No Active Orders' :
            activeTab === 'past'      ? 'No Past Orders'   :
                                        'No Cancelled Orders'
          }
          message={
            activeTab === 'active'
              ? 'You don\'t have any active orders right now. Place an order!'
              : activeTab === 'past'
              ? 'Your completed orders will appear here.'
              : 'You haven\'t cancelled any orders.'
          }
          actionLabel={activeTab !== 'cancelled' ? 'Order Now' : undefined}
          onAction={() => window.location.href = '/home'}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-4"
        >
          {currentOrders.map((order, i) => (
            <motion.div
              key={order._id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <OrderCard
                order={order}
                onCancel={
                  ['pending','accepted'].includes(order.status)
                    ? handleCancel
                    : null
                }
                onReorder={order.status === 'delivered' ? handleReorder : null}
              />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}