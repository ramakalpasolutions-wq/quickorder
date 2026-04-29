'use client';

/**
 * Rating Stars Display Component
 * Read-only star display for ratings
 */

import { Star } from 'lucide-react';

export default function RatingStars({
  rating    = 0,
  maxStars  = 5,
  size      = 'sm',
  showCount = false,
  count     = 0,
  className = ''
}) {
  const sizeMap = { xs: 10, sm: 14, md: 18, lg: 22 };
  const starSize = sizeMap[size] || 14;

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {Array.from({ length: maxStars }).map((_, i) => {
        const filled    = i < Math.floor(rating);
        const halfFilled = !filled && i < rating;

        return (
          <Star
            key={i}
            size={starSize}
            className={`
              flex-shrink-0 transition-colors
              ${filled      ? 'fill-amber-400 text-amber-400' : ''}
              ${halfFilled  ? 'fill-amber-200 text-amber-400' : ''}
              ${!filled && !halfFilled ? 'text-gray-300' : ''}
            `}
          />
        );
      })}
      {showCount && (
        <span className="text-xs text-gray-500 font-medium ml-0.5">
          ({count.toLocaleString()})
        </span>
      )}
    </div>
  );
}