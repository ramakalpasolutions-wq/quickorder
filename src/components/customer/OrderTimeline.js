'use client';

/**
 * Order Timeline Component
 * Visual step-by-step progress of an order from placement to delivery
 */

import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { formatTime } from '../../lib/helpers.js';

// ─── Timeline Steps ───────────────────────────────────────────────────────────
const TIMELINE_STEPS = [
  { status: 'pending',          label: 'Order Placed',       emoji: '📋', key: 'placedAt'          },
  { status: 'accepted',         label: 'Store Accepted',     emoji: '✅', key: 'acceptedAt'        },
  { status: 'preparing',        label: 'Preparing Order',    emoji: '👨‍🍳', key: 'preparingAt'       },
  { status: 'ready',            label: 'Ready for Pickup',   emoji: '📦', key: 'readyAt'           },
  { status: 'rider_assigned',   label: 'Rider Assigned',     emoji: '🏍️', key: 'riderAssignedAt'   },
  { status: 'picked_up',        label: 'Order Picked Up',    emoji: '🛵', key: 'pickedUpAt'        },
  { status: 'out_for_delivery', label: 'Out for Delivery',   emoji: '🚀', key: 'outForDeliveryAt'  },
  { status: 'delivered',        label: 'Delivered!',         emoji: '🎉', key: 'deliveredAt'       }
];

// Status order index
const STATUS_ORDER = TIMELINE_STEPS.map(s => s.status);

export default function OrderTimeline({ order }) {
  const currentStatusIdx = STATUS_ORDER.indexOf(order.status);

  // Handle cancelled orders
  if (order.status === 'cancelled') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4 p-4 bg-red-50
                        border-2 border-red-200 rounded-2xl">
          <span className="text-3xl">❌</span>
          <div>
            <p className="font-black text-red-800">Order Cancelled</p>
            {order.cancellationReason && (
              <p className="text-sm text-red-600 mt-0.5">
                Reason: {order.cancellationReason}
              </p>
            )}
            {order.timeline?.cancelledAt && (
              <p className="text-xs text-red-500 mt-1">
                at {formatTime(order.timeline.cancelledAt)}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {TIMELINE_STEPS.map((step, idx) => {
        const isCompleted = idx <= currentStatusIdx;
        const isActive    = idx === currentStatusIdx;
        const isFuture    = idx > currentStatusIdx;
        const timestamp   = order.timeline?.[step.key];
        const isLast      = idx === TIMELINE_STEPS.length - 1;

        return (
          <div key={step.status} className="flex gap-4">
            {/* ── Left: connector + circle ── */}
            <div className="flex flex-col items-center">
              {/* Step circle */}
              <motion.div
                initial={false}
                animate={{
                  scale:           isActive ? 1.15 : 1,
                  backgroundColor: isCompleted ? '#6366f1' : '#f3f4f6'
                }}
                className={`
                  w-10 h-10 rounded-2xl flex items-center justify-center
                  flex-shrink-0 transition-all duration-500 z-10
                  ${isCompleted ? 'shadow-lg shadow-indigo-200' : ''}
                  ${isActive ? 'ring-4 ring-indigo-100' : ''}
                `}
              >
                {isCompleted ? (
                  isActive ? (
                    <motion.span
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className="text-lg"
                    >
                      {step.emoji}
                    </motion.span>
                  ) : (
                    <Check size={18} className="text-white" />
                  )
                ) : (
                  <span className="text-lg opacity-30">{step.emoji}</span>
                )}
              </motion.div>

              {/* Vertical connector */}
              {!isLast && (
                <div className="w-0.5 flex-1 my-1 overflow-hidden bg-gray-100 rounded-full">
                  <motion.div
                    initial={{ height: '0%' }}
                    animate={{ height: isCompleted ? '100%' : '0%' }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="w-full bg-indigo-400 rounded-full"
                  />
                </div>
              )}
            </div>

            {/* ── Right: label + time ── */}
            <div className={`pb-5 flex-1 ${isLast ? '' : ''}`}>
              <div className="flex items-center justify-between">
                <p className={`font-black text-sm ${
                  isActive ? 'text-indigo-700' :
                  isCompleted ? 'text-gray-800' : 'text-gray-400'
                }`}>
                  {step.label}
                </p>

                {/* Timestamp */}
                {timestamp ? (
                  <span className="text-xs text-gray-500 font-medium">
                    {formatTime(timestamp)}
                  </span>
                ) : isActive ? (
                  <span className="flex items-center gap-1 text-xs font-bold text-indigo-500">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
                    In progress
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}