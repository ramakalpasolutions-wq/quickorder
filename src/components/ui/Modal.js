'use client';

/**
 * Modal Component
 * Accessible modal dialog with backdrop, animations, and close handlers
 */

import { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

// ─── Modal Sizes ──────────────────────────────────────────────────────────────
const MODAL_SIZES = {
  xs:   'max-w-xs',
  sm:   'max-w-sm',
  md:   'max-w-md',
  lg:   'max-w-lg',
  xl:   'max-w-xl',
  '2xl':'max-w-2xl',
  '3xl':'max-w-3xl',
  '4xl':'max-w-4xl',
  full: 'max-w-full mx-4'
};

// ─── Modal Component ──────────────────────────────────────────────────────────
export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size       = 'md',
  showClose  = true,
  closeOnBackdrop = true,
  footer,
  className  = '',
  headerClassName = '',
  bodyClassName   = ''
}) {
  // ── Close on Escape key ──────────────────────────────────────────────────
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape' && isOpen) {
      onClose();
    }
  }, [isOpen, onClose]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // ── Prevent body scroll when modal is open ───────────────────────────────
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        // ── Backdrop ──────────────────────────────────────────────────────
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={closeOnBackdrop ? onClose : undefined}
        >
          {/* Dark backdrop */}
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

          {/* ── Modal Panel ───────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1,   y: 0  }}
            exit={{    opacity: 0, scale: 0.9, y: 20  }}
            transition={{ type: 'spring', duration: 0.4, bounce: 0.3 }}
            onClick={(e) => e.stopPropagation()} // Prevent backdrop click
            className={`
              relative w-full bg-white rounded-3xl shadow-2xl
              overflow-hidden z-10 max-h-[90vh] flex flex-col
              ${MODAL_SIZES[size] || MODAL_SIZES.md}
              ${className}
            `}
          >
            {/* ── Header ──────────────────────────────────────────────────── */}
            {(title || showClose) && (
              <div className={`
                flex items-center justify-between
                px-6 py-4 border-b border-gray-100
                flex-shrink-0
                ${headerClassName}
              `}>
                {title && (
                  <h2 className="text-lg font-bold text-gray-900">
                    {title}
                  </h2>
                )}
                {showClose && (
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onClose}
                    className="w-8 h-8 flex items-center justify-center
                               rounded-xl bg-gray-100 hover:bg-gray-200
                               text-gray-500 hover:text-gray-700
                               transition-all duration-200 ml-auto"
                  >
                    <X size={16} />
                  </motion.button>
                )}
              </div>
            )}

            {/* ── Body ──────────────────────────────────────────────────── */}
            <div className={`
              flex-1 overflow-y-auto px-6 py-5
              ${bodyClassName}
            `}>
              {children}
            </div>

            {/* ── Footer ────────────────────────────────────────────────── */}
            {footer && (
              <div className="px-6 py-4 border-t border-gray-100 flex-shrink-0
                              bg-gray-50/50">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Confirmation Modal ───────────────────────────────────────────────────────
export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title       = 'Are you sure?',
  message     = 'This action cannot be undone.',
  confirmText = 'Confirm',
  cancelText  = 'Cancel',
  variant     = 'danger',  // 'danger' | 'warning' | 'info'
  loading     = false
}) {
  const variantConfig = {
    danger:  { emoji: '🗑️', btnColor: 'bg-red-500 hover:bg-red-600',     icon: '⚠️' },
    warning: { emoji: '⚠️', btnColor: 'bg-amber-500 hover:bg-amber-600', icon: '⚠️' },
    info:    { emoji: 'ℹ️', btnColor: 'bg-blue-500 hover:bg-blue-600',   icon: 'ℹ️' }
  };

  const config = variantConfig[variant] || variantConfig.danger;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      showClose={false}
    >
      <div className="text-center py-2">
        <div className="text-5xl mb-4">{config.emoji}</div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-500 text-sm leading-relaxed mb-6">{message}</p>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 py-2.5 px-4 rounded-xl border-2 border-gray-200
                       text-gray-700 font-semibold text-sm
                       hover:bg-gray-50 transition-all duration-200
                       disabled:opacity-60"
          >
            {cancelText}
          </button>
          <motion.button
            onClick={onConfirm}
            disabled={loading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`flex-1 py-2.5 px-4 rounded-xl text-white font-semibold
                        text-sm transition-all duration-200 disabled:opacity-60
                        flex items-center justify-center gap-2
                        ${config.btnColor}`}
          >
            {loading && (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10"
                        stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            )}
            {confirmText}
          </motion.button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Bottom Sheet (mobile) ────────────────────────────────────────────────────
export function BottomSheet({ isOpen, onClose, title, children, className = '' }) {
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end"
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className={`
              relative w-full bg-white rounded-t-3xl shadow-2xl
              max-h-[85vh] flex flex-col z-10
              ${className}
            `}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
              <div className="w-12 h-1 bg-gray-300 rounded-full" />
            </div>

            {/* Header */}
            {title && (
              <div className="flex items-center justify-between px-5 py-3
                              border-b border-gray-100 flex-shrink-0">
                <h3 className="text-lg font-bold text-gray-900">{title}</h3>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  className="w-8 h-8 flex items-center justify-center
                             rounded-xl bg-gray-100 text-gray-500"
                >
                  <X size={16} />
                </motion.button>
              </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}