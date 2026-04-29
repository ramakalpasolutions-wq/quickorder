'use client';

/**
 * Dropdown Component
 * Custom menu dropdown with Framer Motion animations
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

export default function Dropdown({
  trigger,
  options   = [], // [{ id, label, icon, onClick, danger }]
  align     = 'right', // 'left' | 'right'
  className = ''
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className={`relative inline-block text-left ${className}`} ref={containerRef}>
      {/* ── Trigger ── */}
      <div onClick={() => setIsOpen(!isOpen)}>
        {trigger || (
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl hover:border-gray-300 font-semibold text-sm transition-all shadow-sm">
            Options <ChevronDown size={16} />
          </button>
        )}
      </div>

      {/* ── Menu ── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className={`
              absolute z-50 mt-2 w-56 bg-white rounded-2xl shadow-xl ring-1 ring-black/5 p-1.5
              ${align === 'right' ? 'right-0' : 'left-0'}
            `}
          >
            {options.map((opt, idx) => (
              <button
                key={opt.id || idx}
                onClick={() => {
                  opt.onClick?.();
                  setIsOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold rounded-xl
                  transition-colors
                  ${opt.danger 
                    ? 'text-red-600 hover:bg-red-50' 
                    : 'text-gray-700 hover:bg-gray-50'}
                `}
              >
                {opt.icon && <span className="flex-shrink-0">{opt.icon}</span>}
                {opt.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}