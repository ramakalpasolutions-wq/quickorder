'use client';

/**
 * Tabs Component
 * Animated tab navigation with slider effect
 */

import { motion } from 'framer-motion';

export default function Tabs({
  tabs      = [], // [{ id, label, icon }]
  activeTab,
  onChange,
  variant   = 'pill', // 'pill' | 'underline' | 'contained'
  fullWidth = false,
  className = ''
}) {
  return (
    <div className={`flex items-center ${fullWidth ? 'w-full' : ''} ${className}`}>
      <nav className={`
        flex gap-1 p-1 
        ${variant === 'contained' ? 'bg-gray-100 rounded-2xl' : ''}
        ${fullWidth ? 'w-full' : ''}
      `}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={`
                relative flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold
                transition-all duration-300 rounded-xl whitespace-nowrap
                ${fullWidth ? 'flex-1' : ''}
                ${isActive ? 'text-indigo-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}
                ${variant === 'underline' ? 'rounded-none border-b-2 border-transparent' : ''}
              `}
            >
              {tab.icon && <span>{tab.icon}</span>}
              {tab.label}

              {/* ── Animated Background ── */}
              {isActive && variant === 'pill' && (
                <motion.div
                  layoutId="tab-bg"
                  className="absolute inset-0 bg-white shadow-sm rounded-xl -z-10"
                  transition={{ type: 'spring', duration: 0.5 }}
                />
              )}

              {/* ── Animated Underline ── */}
              {isActive && variant === 'underline' && (
                <motion.div
                  layoutId="tab-underline"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500"
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}