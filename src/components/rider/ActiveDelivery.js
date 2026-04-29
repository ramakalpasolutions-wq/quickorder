'use client';

/**
 * Active Delivery Component
 * Shows current delivery status and actions for rider
 */

import { motion } from 'framer-motion';
import { Phone, MapPin, Package, Navigation, CheckCircle } from 'lucide-react';
import { formatPrice } from '../../lib/helpers.js';
import { ordersAPI } from '../../lib/api.js';
import { useState } from 'react';
import toast from 'react-hot-toast';

const STEPS = [
  { status: 'accepted',         label: 'Head to Store',   icon: '🏪', action: 'picked_up',        actionLabel: 'Picked Up from Store'   },
  { status: 'picked_up',        label: 'Go to Customer',  icon: '🚀', action: 'out_for_delivery', actionLabel: 'Out for Delivery'        },
  { status: 'out_for_delivery', label: 'Deliver Order',   icon: '🏠', action: 'delivered',        actionLabel: '✅ Mark as Delivered'    }
];

export default function ActiveDelivery({ order, onStatusChange }) {
  const [loading, setLoading] = useState(false);

  const currentStep = STEPS.find(s => s.status === order?.status);

  const handleStatusUpdate = async () => {
    if (!currentStep?.action) return;

    try {
      setLoading(true);
      const result = await ordersAPI.updateStatus(order._id, currentStep.action);

      if (result.ok) {
        toast.success(`Status updated!`);
        onStatusChange?.(order._id, currentStep.action);
      } else {
        toast.error(result.message || 'Failed to update');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  if (!order) return null;

  return (
    <div className="space-y-4">
      {/* Order info card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs text-gray-500 font-medium">Active Delivery</p>
            <p className="font-black text-gray-900">{order.orderNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Earnings</p>
            <p className="font-black text-emerald-600 text-lg">
              {formatPrice(order.riderEarning || 55)}
            </p>
          </div>
        </div>

        {/* Progress steps */}
        <div className="flex items-center gap-1 mb-5">
          {STEPS.map((step, i) => {
            const currentIdx = STEPS.findIndex(s => s.status === order.status);
            const isDone = i < currentIdx;
            const isActive = i === currentIdx;

            return (
              <div key={step.status} className="flex items-center flex-1">
                <div className={`
                  w-8 h-8 rounded-xl flex items-center justify-center text-sm
                  flex-shrink-0 font-black transition-all duration-300
                  ${isDone   ? 'bg-emerald-500 text-white' :
                    isActive ? 'bg-indigo-600 text-white ring-4 ring-indigo-100' :
                               'bg-gray-100 text-gray-400'}
                `}>
                  {isDone ? '✓' : step.icon}
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`flex-1 h-1 mx-1 rounded-full ${
                    isDone ? 'bg-emerald-400' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Store + Customer contacts */}
        <div className="space-y-3">
          {/* Store */}
          <div className="flex items-center justify-between p-3 bg-orange-50
                          rounded-xl border border-orange-100">
            <div className="flex items-center gap-2">
              <Package size={16} className="text-orange-600" />
              <div>
                <p className="text-xs text-orange-600 font-bold">PICKUP</p>
                <p className="text-sm font-black text-gray-900">
                  {order.storeId?.name || 'Store'}
                </p>
                <p className="text-xs text-gray-500 line-clamp-1">
                  {order.storeId?.address || ''}
                </p>
              </div>
            </div>
            {order.storeId?.phone && (
              <a href={`tel:${order.storeId.phone}`}
                 className="w-9 h-9 bg-orange-100 rounded-xl
                            flex items-center justify-center text-orange-600">
                <Phone size={16} />
              </a>
            )}
          </div>

          {/* Customer */}
          <div className="flex items-center justify-between p-3 bg-indigo-50
                          rounded-xl border border-indigo-100">
            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-indigo-600" />
              <div>
                <p className="text-xs text-indigo-600 font-bold">DELIVER TO</p>
                <p className="text-sm font-black text-gray-900">
                  {order.customerId?.name || 'Customer'}
                </p>
                <p className="text-xs text-gray-500 line-clamp-1">
                  {order.deliveryAddress?.fullAddress || ''}
                </p>
              </div>
            </div>
            {order.customerId?.phone && (
              <a href={`tel:${order.customerId.phone}`}
                 className="w-9 h-9 bg-indigo-100 rounded-xl
                            flex items-center justify-center text-indigo-600">
                <Phone size={16} />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Action button */}
      {currentStep && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleStatusUpdate}
          disabled={loading}
          className={`
            w-full py-4 font-black text-white rounded-2xl
            shadow-lg transition-all duration-200 text-base
            ${loading ? 'opacity-70' : ''}
            ${currentStep.action === 'delivered'
              ? 'bg-gradient-to-r from-emerald-500 to-green-600 shadow-emerald-200'
              : 'bg-gradient-to-r from-indigo-600 to-purple-600 shadow-indigo-200'
            }
          `}
        >
          {loading ? '⏳ Updating...' : currentStep.actionLabel}
        </motion.button>
      )}
    </div>
  );
}