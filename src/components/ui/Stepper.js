'use client';

/**
 * Stepper Component
 * Visual guide for multi-step processes (Checkout, Registration)
 */

import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

export default function Stepper({
  steps     = [], // ['Address', 'Payment', 'Review']
  current   = 0,
  className = ''
}) {
  return (
    <div className={`flex items-center justify-between w-full relative ${className}`}>
      {/* ── Connecting Line ── */}
      <div className="absolute top-5 left-0 w-full h-0.5 bg-gray-100 -z-10" />
      <div 
        className="absolute top-5 left-0 h-0.5 bg-indigo-500 transition-all duration-500 -z-10"
        style={{ width: `${(current / (steps.length - 1)) * 100}%` }}
      />

      {steps.map((step, idx) => {
        const isCompleted = idx < current;
        const isActive    = idx === current;

        return (
          <div key={idx} className="flex flex-col items-center gap-2">
            <div className={`
              w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm
              transition-all duration-300 border-4
              ${isCompleted ? 'bg-indigo-500 border-indigo-100 text-white' : ''}
              ${isActive ? 'bg-white border-indigo-500 text-indigo-600 scale-110' : ''}
              ${!isActive && !isCompleted ? 'bg-white border-gray-100 text-gray-400' : ''}
            `}>
              {isCompleted ? <Check size={18} /> : idx + 1}
            </div>
            <span className={`text-xs font-black uppercase tracking-tighter ${isActive ? 'text-indigo-600' : 'text-gray-400'}`}>
              {step}
            </span>
          </div>
        );
      })}
    </div>
  );
}