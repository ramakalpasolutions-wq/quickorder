'use client';

/**
 * Cart Summary Component
 * Shows bill breakdown, promo code input, vehicle assignment
 * and proceed to checkout button
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Tag, ChevronRight, Truck, Package, X, CheckCircle } from 'lucide-react';
import { useCart } from '../../hooks/useCart.js';
import { formatPrice } from '../../lib/helpers.js';
import { VEHICLE_LIMITS } from '../../lib/vehicleAssignment.js';
import Button from '../ui/Button.js';
import Input from '../ui/Input.js';

export default function CartSummary({ onCheckout, loading = false }) {
  const {
    items,
    subtotal,
    deliveryFee,
    platformFee,
    promoDiscount,
    promoCode,
    total,
    totalWeightKg,
    vehicleType,
    applyPromo,
    removePromo
  } = useCart();

  const [promoInput, setPromoInput]   = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError,   setPromoError]   = useState('');

  // ── Apply promo code ──────────────────────────────────────────────────────
  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setPromoError('');
    setPromoLoading(true);

    const result = await applyPromo(promoInput.trim());
    if (!result.success) {
      setPromoError('Invalid or expired promo code');
    } else {
      setPromoInput('');
    }

    setPromoLoading(false);
  };

  // ── Vehicle info ──────────────────────────────────────────────────────────
  const vehicle = vehicleType ? VEHICLE_LIMITS[vehicleType] : null;

  const vehicleEmoji = {
    bicycle:      '🚲',
    scooty:       '🛵',
    bike:         '🏍️',
    three_wheeler:'🛺',
    four_wheeler: '🚗'
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-lg overflow-hidden">

      {/* ── Vehicle Assignment Info ── */}
      {vehicle && vehicleType && (
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-50 to-purple-50
                        border-b border-indigo-100">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{vehicleEmoji[vehicleType]}</span>
            <div>
              <p className="text-sm font-black text-indigo-900">
                {vehicle.label} Assigned
              </p>
              <p className="text-xs text-indigo-600">
                {totalWeightKg.toFixed(2)}kg total · {vehicle.description}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="p-5 space-y-4">

        {/* ── Promo Code ── */}
        {!promoCode ? (
          <div className="space-y-2">
            <p className="text-sm font-bold text-gray-700">Have a promo code?</p>
            <div className="flex gap-2">
              <Input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. FIRST50)"
                icon={<Tag size={16} />}
                error={promoError}
                className="flex-1"
                onKeyDown={(e) => e.key === 'Enter' && handleApplyPromo()}
              />
              <Button
                onClick={handleApplyPromo}
                loading={promoLoading}
                variant="secondary"
                size="md"
                className="flex-shrink-0"
              >
                Apply
              </Button>
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center justify-between p-3
                       bg-emerald-50 border-2 border-emerald-200 rounded-2xl"
          >
            <div className="flex items-center gap-2">
              <CheckCircle size={18} className="text-emerald-600" />
              <div>
                <p className="text-sm font-black text-emerald-800">
                  {promoCode} Applied!
                </p>
                <p className="text-xs text-emerald-600">
                  You save {formatPrice(promoDiscount)}
                </p>
              </div>
            </div>
            <button
              onClick={removePromo}
              className="text-emerald-500 hover:text-red-500 transition-colors"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}

        {/* ── Bill Breakdown ── */}
        <div className="space-y-3 pt-2">
          <p className="text-sm font-black text-gray-900 uppercase tracking-wide">
            Bill Details
          </p>

          <div className="space-y-2.5">
            {/* Item subtotal */}
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">
                Item Total ({items.length} {items.length === 1 ? 'item' : 'items'})
              </span>
              <span className="font-bold text-gray-900">{formatPrice(subtotal)}</span>
            </div>

            {/* Delivery fee */}
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 flex items-center gap-1">
                <Truck size={13} />
                Delivery Fee
              </span>
              <span className="font-bold text-gray-900">{formatPrice(deliveryFee)}</span>
            </div>

            {/* Platform fee */}
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 flex items-center gap-1">
                <Package size={13} />
                Platform Fee
              </span>
              <span className="font-bold text-gray-900">{formatPrice(platformFee)}</span>
            </div>

            {/* Promo discount */}
            {promoDiscount > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="flex justify-between text-sm"
              >
                <span className="text-emerald-600 font-semibold">
                  Promo Discount ({promoCode})
                </span>
                <span className="font-black text-emerald-600">
                  -{formatPrice(promoDiscount)}
                </span>
              </motion.div>
            )}
          </div>

          {/* Divider */}
          <div className="border-t-2 border-dashed border-gray-100 pt-3">
            <div className="flex justify-between">
              <span className="text-base font-black text-gray-900">Total</span>
              <motion.span
                key={total}
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                className="text-xl font-black text-indigo-600"
              >
                {formatPrice(total)}
              </motion.span>
            </div>
            {promoDiscount > 0 && (
              <p className="text-xs text-emerald-600 font-bold mt-1 text-right">
                🎉 You saved {formatPrice(promoDiscount)}!
              </p>
            )}
          </div>
        </div>

        {/* ── Checkout Button ── */}
        <Button
          onClick={onCheckout}
          loading={loading}
          fullWidth
          size="lg"
          className="mt-2"
          iconRight={<ChevronRight size={20} />}
        >
          Proceed to Checkout
        </Button>

        {/* Secure payment note */}
        <p className="text-center text-xs text-gray-400 flex items-center justify-center gap-1">
          🔒 Secure checkout · All payments protected
        </p>
      </div>
    </div>
  );
}