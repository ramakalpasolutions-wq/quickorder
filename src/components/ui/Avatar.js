'use client';

/**
 * Avatar Component
 * Displays user profile image or initials with color variations
 */

import Image from 'next/image';

export default function Avatar({
  src,
  name       = '',
  size       = 'md', // 'sm' | 'md' | 'lg' | 'xl'
  status     = null, // 'online' | 'offline' | 'busy'
  border     = false,
  className  = ''
}) {
  const sizeMap = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-base',
    lg: 'w-16 h-16 text-xl',
    xl: 'w-24 h-24 text-2xl'
  };

  const getInitials = (n) => {
    return n.split(' ').map(i => i[0]).slice(0, 2).join('').toUpperCase();
  };

  return (
    <div className={`relative inline-block flex-shrink-0 ${className}`}>
      <div className={`
        ${sizeMap[size]} rounded-full overflow-hidden flex items-center justify-center
        ${border ? 'ring-2 ring-white shadow-sm' : ''}
        ${src ? '' : 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold'}
      `}>
        {src ? (
          <Image 
            src={src} 
            alt={name} 
            fill 
            className="object-cover"
          />
        ) : (
          <span>{getInitials(name) || 'QD'}</span>
        )}
      </div>
      
      {/* ── Status Indicator ── */}
      {status && (
        <span className={`
          absolute bottom-0 right-0 block rounded-full ring-2 ring-white
          ${size === 'sm' ? 'w-2 h-2' : 'w-3 h-3'}
          ${status === 'online' ? 'bg-emerald-500' : ''}
          ${status === 'offline' ? 'bg-gray-400' : ''}
          ${status === 'busy' ? 'bg-rose-500' : ''}
        `} />
      )}
    </div>
  );
}