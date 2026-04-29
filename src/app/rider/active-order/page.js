'use client';

/**
 * Rider Active Order Page
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRider } from '../../../hooks/useRider.js';
import ActiveDelivery from '../../../components/rider/ActiveDelivery.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import { ordersAPI } from '../../../lib/api.js';

export default function RiderActiveOrderPage() {
  const { riderData } = useRider();
  const [activeOrder, setActiveOrder] = useState(null);
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const r = await ordersAPI.getAll({
          status:'rider_assigned,picked_up,out_for_delivery',
          limit: 1
        });
        if (r.ok && r.data?.orders?.[0]) {
          setActiveOrder(r.data.orders[0]);
        }
      } finally { setLoading(false); }
    };
    fetch();
  }, []);

  if (loading) return (
    <div className="space-y-4">
      {Array.from({length:3}).map((_,i) => (
        <div key={i} className="h-32 bg-gray-200 rounded-2xl animate-pulse"/>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black text-gray-900">Active Delivery</h1>

      {activeOrder ? (
        <ActiveDelivery
          order={activeOrder}
          onStatusChange={(orderId, newStatus) => {
            if (newStatus === 'delivered') {
              setActiveOrder(null);
            } else {
              setActiveOrder(prev => prev ? { ...prev, status: newStatus } : null);
            }
          }}
        />
      ) : (
        <EmptyState
          emoji="🏍️"
          title="No Active Delivery"
          message="You don't have an active delivery right now. Go online to receive orders!"
          actionLabel="Go to Home"
          onAction={() => window.location.href = '/home'}
          className="py-16"
        />
      )}
    </div>
  );
}