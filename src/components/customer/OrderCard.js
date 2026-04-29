'use client';

/**
 * Order Card Component
 * Shows order summary in order history list
 * with status, actions, and rating option
 */

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Package, ChevronRight, MapPin, Clock, Star } from 'lucide-react';
import { StatusBadge } from '../ui/Badge.js';
import { formatPrice, formatDateTime, timeAgo } from '../../lib/helpers.js';
import RatingModal from './RatingModal.js';

export default function OrderCard({ order, onCancel, onReorder }) {
  const [showRating, setShowRating] = useState(false);

  const canCancel = ['pending', 'accepted'].includes(order.status);
  const canRate   = order.status === 'delivered' && !order.isRated;
  const canTrack  = ['preparing', 'ready', 'rider_assigned',
                     'picked_up', 'out_for_delivery'].includes(order.status);

  return (
    <>
      <motion.div
        whileHover={{ y: -2, boxShadow: '0 8px 30px rgba(0,0,0,0.08)' }}
        className="bg-white rounded-2xl border border-gray-100 shadow-sm
                   overflow-hidden transition-all duration-300"
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-4
                        border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-2">
            <Package size={16} className="text-gray-400" />
            <span className="text-sm font-black text-gray-700">
              {order.orderNumber}
            </span>
          </div>
          <StatusBadge status={order.status} />
        </div>

        {/* ── Body ── */}
        <div className="px-5 py-4 space-y-3">
          {/* Store + Time */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-black text-gray-900">
                {order.storeId?.name || order.storeName || 'Store'}
              </p>
              <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                <Clock size={11} />
                {timeAgo(order.createdAt)}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="font-black text-lg text-indigo-600">
                {formatPrice(order.totalAmount)}
              </p>
              <p className="text-xs text-gray-500">
                {order.paymentMethod?.toUpperCase()}
              </p>
            </div>
          </div>

          {/* Items preview */}
          <div className="flex flex-wrap gap-1.5">
            {order.items?.slice(0, 3).map((item, i) => (
              <span key={i}
                    className="text-xs font-semibold text-gray-600
                               bg-gray-100 px-2.5 py-1 rounded-full">
                {item.imageEmoji} {item.name} ×{item.qty}
              </span>
            ))}
            {order.items?.length > 3 && (
              <span className="text-xs font-semibold text-indigo-600
                               bg-indigo-50 px-2.5 py-1 rounded-full">
                +{order.items.length - 3} more
              </span>
            )}
          </div>

          {/* Delivery address */}
          {order.deliveryAddress?.fullAddress && (
            <div className="flex items-start gap-1.5 text-xs text-gray-500">
              <MapPin size={12} className="mt-0.5 flex-shrink-0 text-indigo-400" />
              <span className="line-clamp-1">{order.deliveryAddress.fullAddress}</span>
            </div>
          )}

          {/* Rating display if already rated */}
          {order.isRated && order.storeRating && (
            <div className="flex items-center gap-1 text-xs text-amber-600
                            bg-amber-50 px-2.5 py-1 rounded-full w-fit">
              {Array.from({ length: order.storeRating }).map((_, i) => (
                <Star key={i} size={10} className="fill-amber-500 text-amber-500" />
              ))}
              <span className="font-bold ml-0.5">Rated</span>
            </div>
          )}
        </div>

        {/* ── Footer Actions ── */}
        <div className="px-5 py-3 border-t border-gray-100
                        flex items-center justify-between gap-2 bg-gray-50/30">
          <div className="flex gap-2">
            {/* Cancel */}
            {canCancel && onCancel && (
              <button
                onClick={() => onCancel(order._id)}
                className="text-xs font-bold text-red-500 hover:text-red-700
                           hover:bg-red-50 px-3 py-1.5 rounded-xl transition-all"
              >
                Cancel
              </button>
            )}

            {/* Reorder */}
            {order.status === 'delivered' && onReorder && (
              <button
                onClick={() => onReorder(order)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800
                           hover:bg-indigo-50 px-3 py-1.5 rounded-xl transition-all"
              >
                🔄 Reorder
              </button>
            )}

            {/* Rate order */}
            {canRate && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowRating(true)}
                className="text-xs font-bold text-amber-600 hover:text-amber-800
                           bg-amber-50 hover:bg-amber-100
                           px-3 py-1.5 rounded-xl transition-all"
              >
                ⭐ Rate Order
              </motion.button>
            )}
          </div>

          {/* Track / View detail */}
          <Link href={canTrack
            ? `/tracking/${order._id}`
            : `/orders/${order._id}`
          }>
            <motion.div
              whileHover={{ x: 3 }}
              className="flex items-center gap-1 text-xs font-black
                         text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              {canTrack ? '📍 Track' : 'Details'}
              <ChevronRight size={14} />
            </motion.div>
          </Link>
        </div>
      </motion.div>

      {/* Rating Modal */}
      <RatingModal
        isOpen={showRating}
        onClose={() => setShowRating(false)}
        order={order}
      />
    </>
  );
}