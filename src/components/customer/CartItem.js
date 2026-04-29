'use client';

/**
 * Cart Item Component
 * Individual item row in the cart with quantity controls
 */

import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useCart } from '../../hooks/useCart.js';
import { formatPrice } from '../../lib/helpers.js';

export default function CartItem({ item }) {
  const { updateQty, removeItem } = useCart();

  const handleRemove = () => {
    removeItem(item.productId);
  };

  const handleIncrease = () => {
    updateQty(item.productId, item.qty + 1);
  };

  const handleDecrease = () => {
    if (item.qty <= 1) {
      removeItem(item.productId);
    } else {
      updateQty(item.productId, item.qty - 1);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, height: 0 }}
      transition={{ duration: 0.2 }}
      className="flex items-center gap-4 p-4 bg-white rounded-2xl
                 border border-gray-100 shadow-sm"
    >
      {/* ── Product emoji/image ── */}
      <div className="w-14 h-14 rounded-xl bg-gray-50 border border-gray-100
                      flex items-center justify-center text-3xl flex-shrink-0">
        {item.imageEmoji || '📦'}
      </div>

      {/* ── Item info ── */}
      <div className="flex-1 min-w-0">
        <h4 className="font-black text-gray-900 text-sm truncate">{item.name}</h4>
        <p className="text-xs text-gray-500 mt-0.5">
          {item.weightKg < 1
            ? `${(item.weightKg * 1000).toFixed(0)}g`
            : `${item.weightKg}kg`
          } per unit
        </p>
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-sm font-black text-indigo-600">
            {formatPrice(item.price)}
          </span>
          <span className="text-xs text-gray-400">each</span>
        </div>
      </div>

      {/* ── Controls ── */}
      <div className="flex items-center gap-3 flex-shrink-0">
        {/* Subtotal */}
        <span className="text-sm font-black text-gray-900 min-w-[50px] text-right">
          {formatPrice(item.subtotal)}
        </span>

        {/* Quantity controls */}
        <div className="flex items-center gap-1.5 bg-gray-100 rounded-xl p-1">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={handleDecrease}
            className="w-7 h-7 flex items-center justify-center
                       rounded-lg bg-white shadow-sm
                       text-gray-600 hover:text-red-500
                       transition-colors duration-200"
          >
            {item.qty === 1 ? <Trash2 size={13} /> : <Minus size={13} />}
          </motion.button>

          <AnimatePresence mode="wait">
            <motion.span
              key={item.qty}
              initial={{ scale: 1.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              className="text-sm font-black text-gray-900 min-w-[20px] text-center"
            >
              {item.qty}
            </motion.span>
          </AnimatePresence>

          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={handleIncrease}
            disabled={item.qty >= 10}
            className="w-7 h-7 flex items-center justify-center
                       rounded-lg bg-indigo-600 shadow-sm
                       text-white hover:bg-indigo-700
                       disabled:opacity-50
                       transition-colors duration-200"
          >
            <Plus size={13} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}