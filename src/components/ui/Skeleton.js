'use client';

/**
 * Skeleton Component
 * Loading placeholder animations for content
 * Used while data is being fetched
 */

import { motion } from 'framer-motion';

// ─── Base Skeleton ────────────────────────────────────────────────────────────
export default function Skeleton({ className = '', rounded = 'md' }) {
  const roundedMap = {
    sm:   'rounded',
    md:   'rounded-lg',
    lg:   'rounded-xl',
    xl:   'rounded-2xl',
    full: 'rounded-full'
  };

  return (
    <div className={`
      bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200
      bg-[length:200%_100%]
      animate-[shimmer_1.5s_infinite]
      ${roundedMap[rounded] || 'rounded-lg'}
      ${className}
    `}
    style={{
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s infinite linear',
    }}
    />
  );
}

// ─── Store Card Skeleton ──────────────────────────────────────────────────────
export function StoreCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
      {/* Cover image */}
      <div className="h-36 bg-gray-200 animate-pulse" />
      <div className="p-4 space-y-3">
        <div className="h-5 bg-gray-200 rounded-lg animate-pulse w-3/4" />
        <div className="h-3 bg-gray-100 rounded animate-pulse w-1/2" />
        <div className="flex gap-4">
          <div className="h-3 bg-gray-100 rounded animate-pulse w-16" />
          <div className="h-3 bg-gray-100 rounded animate-pulse w-16" />
          <div className="h-3 bg-gray-100 rounded animate-pulse w-16" />
        </div>
      </div>
    </div>
  );
}

// ─── Product Card Skeleton ────────────────────────────────────────────────────
export function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 flex gap-3">
      <div className="w-20 h-20 bg-gray-200 rounded-xl animate-pulse flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4" />
        <div className="h-3 bg-gray-100 rounded animate-pulse w-full" />
        <div className="h-3 bg-gray-100 rounded animate-pulse w-2/3" />
        <div className="flex items-center justify-between">
          <div className="h-5 bg-gray-200 rounded animate-pulse w-16" />
          <div className="h-8 w-8 bg-gray-200 rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  );
}

// ─── Order Card Skeleton ──────────────────────────────────────────────────────
export function OrderCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4">
      <div className="flex justify-between">
        <div className="h-4 bg-gray-200 rounded animate-pulse w-1/3" />
        <div className="h-6 bg-gray-100 rounded-full animate-pulse w-20" />
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-gray-100 rounded animate-pulse w-full" />
        <div className="h-3 bg-gray-100 rounded animate-pulse w-5/6" />
      </div>
      <div className="flex justify-between items-center">
        <div className="h-5 bg-gray-200 rounded animate-pulse w-20" />
        <div className="h-9 bg-gray-200 rounded-xl animate-pulse w-28" />
      </div>
    </div>
  );
}

// ─── Table Row Skeleton ───────────────────────────────────────────────────────
export function TableRowSkeleton({ cols = 5 }) {
  return (
    <tr className="border-b border-gray-100">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-gray-200 rounded animate-pulse"
               style={{ width: `${60 + Math.random() * 40}%` }} />
        </td>
      ))}
    </tr>
  );
}

// ─── Stats Card Skeleton ──────────────────────────────────────────────────────
export function StatsCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-md">
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 bg-gray-200 rounded-xl animate-pulse" />
        <div className="w-14 h-6 bg-gray-100 rounded-full animate-pulse" />
      </div>
      <div className="h-3 bg-gray-100 rounded animate-pulse w-1/2 mb-2" />
      <div className="h-8 bg-gray-200 rounded animate-pulse w-2/3" />
    </div>
  );
}

// ─── Text Block Skeleton ──────────────────────────────────────────────────────
export function TextSkeleton({ lines = 3, className = '' }) {
  const widths = ['w-full', 'w-5/6', 'w-4/5', 'w-3/4', 'w-2/3', 'w-1/2'];

  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className={`h-3 bg-gray-200 rounded animate-pulse
                      ${widths[i % widths.length]}`}
        />
      ))}
    </div>
  );
}

// ─── Avatar Skeleton ──────────────────────────────────────────────────────────
export function AvatarSkeleton({ size = 'md' }) {
  const sizeMap = { sm: 'w-8 h-8', md: 'w-10 h-10', lg: 'w-14 h-14', xl: 'w-20 h-20' };

  return (
    <div className={`${sizeMap[size]} bg-gray-200 rounded-full animate-pulse flex-shrink-0`} />
  );
}

// ─── Grid Skeleton (multiple cards) ──────────────────────────────────────────
export function GridSkeleton({ count = 6, CardComponent = StoreCardSkeleton }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <CardComponent key={i} />
      ))}
    </div>
  );
}