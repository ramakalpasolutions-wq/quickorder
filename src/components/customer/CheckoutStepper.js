'use client';

/**
 * Checkout Stepper Component
 * 3-step checkout flow: Address → Payment → Confirmation
 */

import { motion, AnimatePresence } from 'framer-motion';
import { Check, MapPin, CreditCard, CheckCircle } from 'lucide-react';

const STEPS = [
  { id: 0, label: 'Address',  icon: <MapPin size={18} />,      desc: 'Delivery location'   },
  { id: 1, label: 'Payment',  icon: <CreditCard size={18} />,  desc: 'Choose payment method'},
  { id: 2, label: 'Confirm',  icon: <CheckCircle size={18} />, desc: 'Place your order'     }
];

export default function CheckoutStepper({ currentStep = 0, onStepClick }) {
  return (
    <div className="w-full">
      {/* ── Steps row ── */}
      <div className="flex items-center">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < currentStep;
          const isActive    = idx === currentStep;
          const isLast      = idx === STEPS.length - 1;

          return (
            <div key={step.id} className="flex items-center flex-1">
              {/* Step circle */}
              <div className="flex flex-col items-center">
                <motion.button
                  whileHover={isCompleted ? { scale: 1.1 } : {}}
                  whileTap={isCompleted  ? { scale: 0.95 } : {}}
                  onClick={() => isCompleted && onStepClick?.(step.id)}
                  className={`
                    w-11 h-11 rounded-2xl flex items-center justify-center
                    font-black text-sm transition-all duration-300
                    ${isCompleted
                      ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200 cursor-pointer'
                      : isActive
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 ring-4 ring-indigo-100'
                      : 'bg-gray-100 text-gray-400 cursor-default'
                    }
                  `}
                >
                  {isCompleted ? <Check size={20} /> : step.icon}
                </motion.button>

                {/* Label */}
                <div className="mt-2 text-center">
                  <p className={`text-xs font-black ${
                    isActive ? 'text-indigo-600' :
                    isCompleted ? 'text-emerald-600' : 'text-gray-400'
                  }`}>
                    {step.label}
                  </p>
                  <p className="text-xs text-gray-400 hidden sm:block">
                    {step.desc}
                  </p>
                </div>
              </div>

              {/* Connector line */}
              {!isLast && (
                <div className="flex-1 h-1 mx-2 mb-6 rounded-full overflow-hidden bg-gray-100">
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={{ width: isCompleted ? '100%' : '0%' }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="h-full bg-gradient-to-r from-emerald-400 to-indigo-500 rounded-full"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}