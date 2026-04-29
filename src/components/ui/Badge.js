'use client';

/**
 * Badge Component
 * Small status indicator with multiple color variants
 */

import { motion } from 'framer-motion';

// ─── Badge Variants ───────────────────────────────────────────────────────────
const BADGE_VARIANTS = {
  default:  'bg-gray-100 text-gray-700',
  primary:  'bg-indigo-100 text-indigo-700',
  success:  'bg-emerald-100 text-emerald-700',
  warning:  'bg-amber-100 text-amber-700',
  danger:   'bg-red-100 text-red-700',
  info:     'bg-blue-100 text-blue-700',
  purple:   'bg-purple-100 text-purple-700',
  orange:   'bg-orange-100 text-orange-700',
  pink:     'bg-pink-100 text-pink-700',
  dark:     'bg-gray-800 text-white'
};

// ─── Order Status → Badge variant ────────────────────────────────────────────
export const STATUS_BADGE_MAP = {
  pending:          'warning',
  accepted:         'info',
  preparing:        'orange',
  ready:            'purple',
  rider_assigned:   'info',
  picked_up:        'primary',
  out_for_delivery: 'primary',
  delivered:        'success',
  cancelled:        'danger',
  refunded:         'default'
};

// ─── Badge Component ──────────────────────────────────────────────────────────
export default function Badge({
  children,
  variant    = 'default',
  size       = 'sm',
  dot        = false,     // Show colored dot prefix
  pulse      = false,     // Animate dot (for "live" indicators)
  rounded    = 'full',    // 'full' | 'lg' | 'md'
  className  = '',
  onClick
}) {
  const sizeMap = {
    xs: 'text-xs px-1.5 py-0.5',
    sm: 'text-xs px-2.5 py-1',
    md: 'text-sm px-3 py-1.5',
    lg: 'text-sm px-4 py-2'
  };

  const roundedMap = {
    full: 'rounded-full',
    lg:   'rounded-lg',
    md:   'rounded-md'
  };

  const dotColorMap = {
    default: 'bg-gray-500',
    primary: 'bg-indigo-500',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger:  'bg-red-500',
    info:    'bg-blue-500',
    purple:  'bg-purple-500',
    orange:  'bg-orange-500',
    pink:    'bg-pink-500',
    dark:    'bg-white'
  };

  const Comp = onClick ? motion.button : motion.span;

  return (
    <Comp
      whileHover={onClick ? { scale: 1.05 } : {}}
      whileTap={onClick   ? { scale: 0.95 } : {}}
      onClick={onClick}
      className={`
        inline-flex items-center gap-1.5 font-semibold
        ${sizeMap[size]    || sizeMap.sm}
        ${roundedMap[rounded] || 'rounded-full'}
        ${BADGE_VARIANTS[variant] || BADGE_VARIANTS.default}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      {/* Dot indicator */}
      {dot && (
        <span className="relative flex-shrink-0">
          <span className={`
            inline-block w-1.5 h-1.5 rounded-full
            ${dotColorMap[variant] || 'bg-gray-500'}
          `} />
          {pulse && (
            <span className={`
              absolute inset-0 rounded-full animate-ping opacity-75
              ${dotColorMap[variant] || 'bg-gray-500'}
            `} />
          )}
        </span>
      )}

      {children}
    </Comp>
  );
}

// ─── Status Badge (for orders) ────────────────────────────────────────────────
export function StatusBadge({ status, className = '' }) {
  const statusConfig = {
    pending:          { label: 'Pending',        variant: 'warning', dot: true },
    accepted:         { label: 'Accepted',       variant: 'info',    dot: true },
    preparing:        { label: 'Preparing',      variant: 'orange',  dot: true, pulse: true },
    ready:            { label: 'Ready',          variant: 'purple',  dot: true },
    rider_assigned:   { label: 'Rider Assigned', variant: 'info',    dot: true },
    picked_up:        { label: 'Picked Up',      variant: 'primary', dot: true },
    out_for_delivery: { label: 'Out for Delivery', variant: 'primary', dot: true, pulse: true },
    delivered:        { label: 'Delivered',      variant: 'success', dot: true },
    cancelled:        { label: 'Cancelled',      variant: 'danger',  dot: false },
    refunded:         { label: 'Refunded',       variant: 'default', dot: false }
  };

  const config = statusConfig[status] || { label: status, variant: 'default' };

  return (
    <Badge
      variant={config.variant}
      dot={config.dot}
      pulse={config.pulse}
      className={className}
    >
      {config.label}
    </Badge>
  );
}

// ─── Notification Badge (unread count) ───────────────────────────────────────
export function NotifBadge({ count, className = '' }) {
  if (!count || count <= 0) return null;

  return (
    <motion.span
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      className={`
        inline-flex items-center justify-center
        min-w-5 h-5 px-1.5
        bg-red-500 text-white
        text-xs font-bold rounded-full
        ${className}
      `}
    >
      {count > 99 ? '99+' : count}
    </motion.span>
  );
}