'use client';

/**
 * Store Order Card
 * For store owners to manage incoming orders
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Phone, Check, X, ChefHat } from 'lucide-react';
import { StatusBadge } from '../ui/Badge.js';
import { formatPrice, timeAgo } from '../../lib/helpers.js';
import { ordersAPI } from '../../lib/api.js';
import toast from 'react-hot-toast';

export default function StoreOrderCard({ order, onStatusChange }) {
  const [loading, setLoading] = useState(false);

  const updateStatus = async (newStatus) => {
    try {
      setLoading(true);
      const result = await ordersAPI.updateStatus(order._id, newStatus);
      if (result.ok) {
        toast.success(`Order marked as ${newStatus}`);
        onStatusChange?.(order._id, newStatus);
      } else {
        toast.error(result.message || 'Failed to update status');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-100">
        <div>
          <span className="text-sm font-black text-gray-800">{order.orderNumber}</span>
          <span className="text-xs text-gray-500 ml-2">{timeAgo(order.createdAt)}</span>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {/* Body */}
      <div className="px-5 py-4">
        {/* Customer */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-sm font-black text-gray-900">
              {order.customerId?.name || 'Customer'}
            </p>
            <p className="text-xs text-gray-500">
              {order.deliveryAddress?.city || 'Delivery'}
            </p>
          </div>
          {order.customerId?.phone && (
            <a
              href={`tel:${order.customerId.phone}`}
              className="w-9 h-9 bg-emerald-50 hover:bg-emerald-100
                         rounded-xl flex items-center justify-center
                         text-emerald-600 transition-colors"
            >
              <Phone size={16} />
            </a>
          )}
        </div>

        {/* Items */}
        <div className="space-y-1.5 mb-4">
          {order.items?.map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span className="text-gray-700 font-medium">
                {item.imageEmoji} {item.name} ×{item.qty}
              </span>
              <span className="font-bold text-gray-900">{formatPrice(item.subtotal)}</span>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="flex justify-between border-t border-gray-100 pt-3">
          <span className="text-sm font-bold text-gray-700">Total</span>
          <span className="text-base font-black text-indigo-600">
            {formatPrice(order.totalAmount)}
          </span>
        </div>
      </div>

      {/* Action buttons */}
      <div className="px-5 pb-4 flex gap-2">
        {order.status === 'pending' && (
          <>
            <button
              onClick={() => updateStatus('accepted')}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 py-2.5
                         bg-emerald-500 hover:bg-emerald-600 text-white
                         font-black text-sm rounded-xl transition-all"
            >
              <Check size={16} /> Accept
            </button>
            <button
              onClick={() => updateStatus('cancelled')}
              disabled={loading}
              className="flex items-center justify-center gap-2 px-4 py-2.5
                         bg-red-50 hover:bg-red-100 text-red-600
                         font-black text-sm rounded-xl transition-all"
            >
              <X size={16} />
            </button>
          </>
        )}

        {order.status === 'accepted' && (
          <button
            onClick={() => updateStatus('preparing')}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 py-2.5
                       bg-orange-500 hover:bg-orange-600 text-white
                       font-black text-sm rounded-xl transition-all"
          >
            <ChefHat size={16} /> Start Preparing
          </button>
        )}

        {order.status === 'preparing' && (
          <button
            onClick={() => updateStatus('ready')}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 py-2.5
                       bg-purple-500 hover:bg-purple-600 text-white
                       font-black text-sm rounded-xl transition-all"
          >
            <Check size={16} /> Mark Ready
          </button>
        )}
      </div>
    </motion.div>
  );
}