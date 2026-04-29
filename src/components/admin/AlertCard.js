'use client';

/**
 * Alert Card Component
 * Shows fraud alerts and system warnings in admin panel
 */

import { motion } from 'framer-motion';
import { AlertTriangle, X, ExternalLink } from 'lucide-react';

const SEVERITY_CONFIG = {
  low:    { bg: 'bg-blue-50',   border: 'border-blue-200',  text: 'text-blue-800',   badge: 'bg-blue-100 text-blue-700',   icon: '🔵' },
  medium: { bg: 'bg-amber-50',  border: 'border-amber-200', text: 'text-amber-800',  badge: 'bg-amber-100 text-amber-700', icon: '🟡' },
  high:   { bg: 'bg-red-50',    border: 'border-red-200',   text: 'text-red-800',    badge: 'bg-red-100 text-red-700',     icon: '🔴' }
};

export default function AlertCard({ alert, onDismiss, onView }) {
  const config = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.medium;

  const typeLabels = {
    no_movement:         '🚫 No Movement',
    gps_spoofing:        '📡 GPS Spoofing',
    route_deviation:     '🗺️ Route Deviation',
    high_cancellation:   '❌ High Cancellation',
    suspicious_activity: '⚠️ Suspicious Activity'
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className={`
        relative p-4 rounded-2xl border-2
        ${config.bg} ${config.border}
        flex items-start gap-3
      `}
    >
      {/* Severity pulse */}
      {alert.severity === 'high' && (
        <motion.div
          animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute top-3 right-3 w-2 h-2 bg-red-500 rounded-full"
        />
      )}

      {/* Icon */}
      <div className={`
        w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0
        ${config.badge}
      `}>
        <AlertTriangle size={18} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-xs font-black px-2 py-0.5 rounded-full ${config.badge}`}>
            {config.icon} {alert.severity?.toUpperCase()}
          </span>
          <span className="text-xs font-bold text-gray-500">
            {typeLabels[alert.type] || alert.type}
          </span>
        </div>

        <p className={`text-sm font-bold ${config.text} mb-1`}>
          {alert.description || 'Suspicious activity detected'}
        </p>

        {alert.riderId?.userId?.name && (
          <p className="text-xs text-gray-600">
            Rider: {alert.riderId.userId.name}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 flex-shrink-0">
        {onView && (
          <button
            onClick={() => onView(alert)}
            className={`
              p-1.5 rounded-lg transition-colors
              ${config.text} hover:opacity-70
            `}
          >
            <ExternalLink size={14} />
          </button>
        )}
        {onDismiss && (
          <button
            onClick={() => onDismiss(alert._id)}
            className="p-1.5 rounded-lg text-gray-400
                       hover:text-gray-600 hover:bg-white/50 transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </motion.div>
  );
}