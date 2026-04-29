'use client';

/**
 * Store Stats Component
 * Quick metrics for store dashboard
 */

import { motion } from 'framer-motion';
import { ShoppingBag, DollarSign, Star, Clock } from 'lucide-react';
import { formatPrice } from '../../lib/helpers.js';

export default function StoreStats({ stats, loading = false }) {
  const metrics = [
    { label: "Today's Orders",   value: stats?.todayOrders   || 0,   icon: <ShoppingBag size={18} />, color: 'indigo', format: 'number' },
    { label: "Today's Revenue",  value: stats?.todayRevenue  || 0,   icon: <DollarSign  size={18} />, color: 'emerald',format: 'currency'},
    { label: 'Rating',           value: stats?.rating        || '—', icon: <Star        size={18} />, color: 'amber',  format: 'raw'    },
    { label: 'Avg Prep Time',    value: stats?.avgPrepTime   || 0,   icon: <Clock       size={18} />, color: 'purple', format: 'time'   }
  ];

  const colorMap = {
    indigo:  'bg-indigo-100 text-indigo-600',
    emerald: 'bg-emerald-100 text-emerald-600',
    amber:   'bg-amber-100 text-amber-600',
    purple:  'bg-purple-100 text-purple-600'
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((metric, i) => (
        <motion.div
          key={metric.label}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
          className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm"
        >
          {loading ? (
            <div className="animate-pulse space-y-3">
              <div className="w-10 h-10 bg-gray-200 rounded-xl" />
              <div className="h-3 bg-gray-200 rounded w-3/4" />
              <div className="h-6 bg-gray-200 rounded w-1/2" />
            </div>
          ) : (
            <>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${colorMap[metric.color]}`}>
                {metric.icon}
              </div>
              <p className="text-xs font-semibold text-gray-500 mb-1">{metric.label}</p>
              <p className="text-xl font-black text-gray-900">
                {metric.format === 'currency' ? formatPrice(metric.value) :
                 metric.format === 'time'     ? `${metric.value}m`        :
                                                metric.value              }
              </p>
            </>
          )}
        </motion.div>
      ))}
    </div>
  );
}