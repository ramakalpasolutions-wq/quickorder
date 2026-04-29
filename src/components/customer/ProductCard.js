'use client';

/**
 * Product Card Component
 * Shows product with add-to-cart button and quantity controls
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus, Leaf, Star } from 'lucide-react';
import { useCart } from '../../hooks/useCart.js';
import { formatPrice } from '../../lib/helpers.js';

export default function ProductCard({ product, store }) {
  const { items, addItem, updateQty, removeItem } = useCart();
  const [adding, setAdding] = useState(false);

  // Find if product is already in cart
  const cartItem = items.find(i => i.productId === product._id?.toString());
  const cartQty  = cartItem?.qty || 0;

  // ── Add to cart ───────────────────────────────────────────────────────────
  const handleAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!product.isAvailable || product.stockQty === 0) return;

    setAdding(true);

    const result = addItem(product, store);

    if (!result.success && result.conflict) {
      // Different store conflict - show confirm
      if (window.confirm(result.message)) {
        // Clear cart then add
        const { clearCart } = useCart();
        clearCart();
        addItem(product, store);
      }
    }

    setTimeout(() => setAdding(false), 600);
  };

  const handleIncrease = (e) => {
    e.preventDefault();
    e.stopPropagation();
    updateQty(product._id?.toString(), cartQty + 1);
  };

  const handleDecrease = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (cartQty === 1) {
      removeItem(product._id?.toString());
    } else {
      updateQty(product._id?.toString(), cartQty - 1);
    }
  };

  const isLowStock  = product.stockQty > 0 && product.stockQty <= product.minStockAlert;
  const isOutOfStock= product.stockQty === 0 || !product.isAvailable;
  const discount    = product.mrp && product.mrp > product.price
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
    : 0;

  return (
    <motion.div
      whileHover={{ y: -2, boxShadow: '0 8px 30px rgba(0,0,0,0.08)' }}
      className={`
        bg-white rounded-2xl border border-gray-100 p-4
        flex gap-4 transition-all duration-300
        ${isOutOfStock ? 'opacity-60' : ''}
      `}
    >
      {/* ── Product Image ── */}
      <div className="relative flex-shrink-0">
        <div className="w-20 h-20 rounded-xl bg-gray-50
                        flex items-center justify-center text-4xl
                        border border-gray-100">
          {product.imageEmoji || '📦'}
        </div>

        {/* Veg/Non-veg indicator */}
        <div className={`
          absolute -top-1 -left-1 w-4 h-4 rounded-sm border-2
          flex items-center justify-center
          ${product.isVeg
            ? 'border-emerald-600 bg-white'
            : 'border-red-600 bg-white'
          }
        `}>
          <div className={`w-2 h-2 rounded-full ${product.isVeg ? 'bg-emerald-600' : 'bg-red-600'}`} />
        </div>

        {/* Discount badge */}
        {discount > 0 && (
          <span className="absolute -top-1 -right-1 text-xs font-black text-white
                           bg-red-500 px-1.5 py-0.5 rounded-full">
            -{discount}%
          </span>
        )}
      </div>

      {/* ── Product Info ── */}
      <div className="flex-1 min-w-0">
        <h4 className="font-black text-gray-900 text-sm leading-tight mb-1 line-clamp-1">
          {product.name}
        </h4>

        {product.description && (
          <p className="text-xs text-gray-500 mb-2 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        )}

        {/* Weight */}
        <p className="text-xs text-gray-400 mb-2">
          {product.weightKg < 1
            ? `${(product.weightKg * 1000).toFixed(0)}g`
            : `${product.weightKg}kg`
          }
        </p>

        {/* Low stock warning */}
        {isLowStock && (
          <p className="text-xs font-bold text-amber-600 mb-2">
            ⚠️ Only {product.stockQty} left
          </p>
        )}

        {/* Price row */}
        <div className="flex items-center justify-between mt-auto">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-black text-gray-900">
              {formatPrice(product.price)}
            </span>
            {product.mrp && product.mrp > product.price && (
              <span className="text-xs text-gray-400 line-through">
                {formatPrice(product.mrp)}
              </span>
            )}
          </div>

          {/* Add to cart / Quantity control */}
          <AnimatePresence mode="wait">
            {isOutOfStock ? (
              <span className="text-xs font-bold text-gray-400 bg-gray-100
                               px-3 py-1.5 rounded-xl">
                Out of Stock
              </span>
            ) : cartQty === 0 ? (
              <motion.button
                key="add"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={handleAdd}
                disabled={adding}
                className="flex items-center gap-1.5 px-3 py-1.5
                           bg-gradient-to-r from-indigo-500 to-purple-600
                           text-white text-sm font-black rounded-xl
                           shadow-md shadow-indigo-200
                           disabled:opacity-70 transition-all duration-200"
              >
                {adding ? '✓' : <><Plus size={14} /> Add</>}
              </motion.button>
            ) : (
              <motion.div
                key="qty"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="flex items-center gap-2 bg-indigo-50
                           border-2 border-indigo-200 rounded-xl px-2 py-1"
              >
                <motion.button
                  whileTap={{ scale: 0.85 }}
                  onClick={handleDecrease}
                  className="w-6 h-6 flex items-center justify-center
                             rounded-lg bg-white shadow-sm text-indigo-600
                             hover:bg-indigo-100 transition-colors"
                >
                  <Minus size={13} />
                </motion.button>
                <motion.span
                  key={cartQty}
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  className="text-sm font-black text-indigo-700 min-w-[16px] text-center"
                >
                  {cartQty}
                </motion.span>
                <motion.button
                  whileTap={{ scale: 0.85 }}
                  onClick={handleIncrease}
                  className="w-6 h-6 flex items-center justify-center
                             rounded-lg bg-indigo-600 shadow-sm text-white
                             hover:bg-indigo-700 transition-colors"
                >
                  <Plus size={13} />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}