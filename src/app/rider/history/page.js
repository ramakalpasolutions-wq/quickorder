'use client';

/**
 * Rider Delivery History Page
 */

import { useState, useEffect } from 'react';
import { ordersAPI } from '../../../lib/api.js';
import { StatusBadge } from '../../../components/ui/Badge.js';
import { formatPrice, timeAgo } from '../../../lib/helpers.js';
import { OrderCardSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';

export default function RiderHistoryPage() {
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const r = await ordersAPI.getAll({
          status: 'delivered,cancelled',
          limit:  20
        });
        if (r.ok) setOrders(r.data?.orders || []);
      } finally { setLoading(false); }
    };
    fetch();
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-gray-900">Delivery History</h1>
        <p className="text-sm text-gray-500">{orders.length} deliveries</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({length:5}).map((_,i) => <OrderCardSkeleton key={i}/>)}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState emoji="📦" title="No Deliveries Yet" message="Your delivery history will appear here."/>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order._id}
                 className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-gray-500">{order.orderNumber}</span>
                <StatusBadge status={order.status}/>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm">{order.storeId?.name || 'Store'}</p>
                  <p className="text-xs text-gray-400">{timeAgo(order.createdAt)}</p>
                </div>
                <p className="font-black text-emerald-600">
                  {formatPrice(40)} {/* Base earning */}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}