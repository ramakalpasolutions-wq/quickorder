'use client';

/**
 * Order Context
 * Manages active order state and real-time order updates
 * Tracks current order being delivered
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ordersAPI } from '../lib/api.js';

// ─── Context Creation ─────────────────────────────────────────────────────────
const OrderContext = createContext(null);

// ─── Provider Component ───────────────────────────────────────────────────────
export function OrderProvider({ children }) {
  // ── State ──────────────────────────────────────────────────────────────────
  const [activeOrder,   setActiveOrder]   = useState(null);
  const [orders,        setOrders]        = useState([]);
  const [loading,       setLoading]       = useState(false);
  const [trackingData,  setTrackingData]  = useState(null);
  const [pollingActive, setPollingActive] = useState(false);

  // ── Auto-poll active order every 30 seconds ───────────────────────────────
  useEffect(() => {
    if (!activeOrder || !pollingActive) return;

    // Only poll for non-terminal statuses
    const terminalStatuses = ['delivered', 'cancelled', 'refunded'];
    if (terminalStatuses.includes(activeOrder.status)) {
      setPollingActive(false);
      return;
    }

    const interval = setInterval(() => {
      refreshActiveOrder(activeOrder._id);
    }, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [activeOrder, pollingActive]);

  // ── Fetch Orders ──────────────────────────────────────────────────────────
  const fetchOrders = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      const result = await ordersAPI.getAll(params);

      if (result.ok && result.data) {
        setOrders(result.data.orders || result.data);

        // Find active order (non-terminal)
        const active = (result.data.orders || result.data).find(o =>
          !['delivered', 'cancelled', 'refunded'].includes(o.status)
        );

        if (active) {
          setActiveOrder(active);
          setPollingActive(true);
        }
      }
    } catch (error) {
      console.error('fetchOrders error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Refresh Active Order ──────────────────────────────────────────────────
  const refreshActiveOrder = useCallback(async (orderId) => {
    try {
      const result = await ordersAPI.getById(orderId);

      if (result.ok && result.data) {
        setActiveOrder(result.data);

        // Update in orders list too
        setOrders(prev => prev.map(o =>
          o._id === orderId ? result.data : o
        ));

        // Stop polling if delivered/cancelled
        if (['delivered', 'cancelled', 'refunded'].includes(result.data.status)) {
          setPollingActive(false);
        }
      }
    } catch (error) {
      console.error('refreshActiveOrder error:', error);
    }
  }, []);

  // ── Place Order ───────────────────────────────────────────────────────────
  const placeOrder = useCallback(async (orderData) => {
    try {
      setLoading(true);
      const result = await ordersAPI.create(orderData);

      if (result.ok && result.data) {
        const newOrder = result.data.order || result.data;
        setActiveOrder(newOrder);
        setOrders(prev => [newOrder, ...prev]);
        setPollingActive(true);
        return { success: true, order: newOrder };
      }

      return { success: false, error: result.message };
    } catch (error) {
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Update Order Status ───────────────────────────────────────────────────
  const updateOrderStatus = useCallback((orderId, newStatus, additionalData = {}) => {
    const updateFn = (order) => {
      if (order._id !== orderId) return order;
      return {
        ...order,
        status: newStatus,
        ...additionalData,
        timeline: {
          ...order.timeline,
          [`${newStatus}At`]: new Date()
        }
      };
    };

    setOrders(prev => prev.map(updateFn));
    setActiveOrder(prev => prev?._id === orderId ? updateFn(prev) : prev);
  }, []);

  // ── Cancel Order ──────────────────────────────────────────────────────────
  const cancelOrder = useCallback(async (orderId, reason) => {
    try {
      const result = await ordersAPI.cancel(orderId, reason);

      if (result.ok) {
        updateOrderStatus(orderId, 'cancelled', { cancellationReason: reason });
        if (activeOrder?._id === orderId) {
          setActiveOrder(null);
          setPollingActive(false);
        }
        return { success: true };
      }

      return { success: false, error: result.message };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }, [activeOrder, updateOrderStatus]);

  // ── Rate Order ────────────────────────────────────────────────────────────
  const rateOrder = useCallback(async (orderId, ratings) => {
    try {
      const result = await ordersAPI.rate(orderId, ratings);

      if (result.ok) {
        setOrders(prev => prev.map(o =>
          o._id === orderId
            ? { ...o, isRated: true, ...ratings }
            : o
        ));
        return { success: true };
      }

      return { success: false, error: result.message };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }, []);

  // ── Clear Active Order ────────────────────────────────────────────────────
  const clearActiveOrder = useCallback(() => {
    setActiveOrder(null);
    setPollingActive(false);
    setTrackingData(null);
  }, []);

  // ── Context Value ─────────────────────────────────────────────────────────
  const value = {
    // State
    activeOrder,
    orders,
    loading,
    trackingData,
    pollingActive,

    // Actions
    fetchOrders,
    placeOrder,
    updateOrderStatus,
    cancelOrder,
    rateOrder,
    refreshActiveOrder,
    clearActiveOrder,
    setTrackingData,
    setActiveOrder
  };

  return (
    <OrderContext.Provider value={value}>
      {children}
    </OrderContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useOrderContext() {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrderContext must be used within OrderProvider');
  }
  return context;
}

export default OrderContext;