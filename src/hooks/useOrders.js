'use client';

/**
 * useOrders Hook
 * Fetch and manage orders with loading states
 */

import { useState, useEffect, useCallback } from 'react';
import { ordersAPI } from '../lib/api.js';

export function useOrders(params = {}) {
  const [orders,   setOrders]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [meta,     setMeta]     = useState(null);

  const fetchOrders = useCallback(async (fetchParams = {}) => {
    try {
      setLoading(true);
      setError(null);

      const result = await ordersAPI.getAll({ ...params, ...fetchParams });

      if (result.ok) {
        setOrders(result.data?.orders || result.data || []);
        setMeta(result.meta || null);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return { orders, loading, error, meta, refetch: fetchOrders, setOrders };
}

export default useOrders;