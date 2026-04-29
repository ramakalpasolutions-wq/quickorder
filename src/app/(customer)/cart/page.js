'use client';

/**
 * Cart Page
 * Shows cart items, address selection, promo code, bill breakdown
 * Vehicle assignment display and checkout button
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingCart, MapPin, Plus, ChevronRight,
  Truck, Package, Tag, AlertCircle
} from 'lucide-react';
import { useCart } from '../../../hooks/useCart.js';
import { useAuth } from '../../../hooks/useAuth.js';
import CartItem from '../../../components/customer/CartItem.js';
import CartSummary from '../../../components/customer/CartSummary.js';
import AddressCard from '../../../components/customer/AddressCard.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import { ConfirmModal } from '../../../components/ui/Modal.js';
import Button from '../../../components/ui/Button.js';
import { VEHICLE_LIMITS } from '../../../lib/vehicleAssignment.js';
import { formatPrice } from '../../../lib/helpers.js';
import Link from 'next/link';

export default function CartPage() {
  const router  = useRouter();
  const { user } = useAuth();
  const {
    items, storeId, storeName, storeCategory,
    itemCount, subtotal, total, deliveryFee, platformFee,
    totalWeightKg, vehicleType, promoCode,
    clearCart, isEmpty
  } = useCart();

  const [selectedAddress, setSelectedAddress] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [addresses, setAddresses] = useState([]);

  // ── Load user addresses ───────────────────────────────────────────────────
  useEffect(() => {
    if (user?.addresses?.length > 0) {
      setAddresses(user.addresses);
      // Auto-select default address
      const defaultAddr = user.addresses.find(a => a.isDefault);
      if (defaultAddr) setSelectedAddress(defaultAddr);
    }
  }, [user]);

  // ── Vehicle info ──────────────────────────────────────────────────────────
  const vehicleInfo = vehicleType ? VEHICLE_LIMITS[vehicleType] : null;
  const vehicleEmoji = {
    bicycle:      '🚲',
    scooty:       '🛵',
    bike:         '🏍️',
    three_wheeler:'🛺',
    four_wheeler: '🚗'
  };

  // ── Handle proceed to checkout ────────────────────────────────────────────
  const handleCheckout = () => {
    if (!selectedAddress) {
      // Scroll to address section
      document.getElementById('address-section')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    // Store selected address in sessionStorage for checkout page
    sessionStorage.setItem('checkout_address', JSON.stringify(selectedAddress));
    router.push('/checkout');
  };

  if (isEmpty) {
    return (
      <div className="max-w-lg mx-auto px-4 py-4">
        <EmptyState
          emoji="🛒"
          title="Your Cart is Empty"
          message="Add items from a store to get started. Food, groceries, medicines — we deliver it all!"
          actionLabel="Browse Stores"
          onAction={() => router.push('/home')}
          className="py-20"
        />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-5 pb-32">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Your Cart</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {itemCount} item{itemCount !== 1 ? 's' : ''} from{' '}
            <span className="font-bold text-gray-700">{storeName}</span>
          </p>
        </div>

        <button
          onClick={() => setShowClearConfirm(true)}
          className="text-xs font-bold text-red-500 hover:text-red-700
                     transition-colors px-3 py-1.5 rounded-xl
                     hover:bg-red-50"
        >
          Clear Cart
        </button>
      </div>

      {/* ── Vehicle Assignment Info ── */}
      {vehicleType && vehicleInfo && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 p-4
                     bg-gradient-to-r from-indigo-50 to-purple-50
                     border border-indigo-200 rounded-2xl"
        >
          <span className="text-3xl">{vehicleEmoji[vehicleType]}</span>
          <div>
            <p className="font-black text-indigo-900 text-sm">
              {vehicleInfo.label} will deliver your order
            </p>
            <p className="text-xs text-indigo-600">
              {totalWeightKg.toFixed(2)}kg · {vehicleInfo.description}
            </p>
          </div>
        </motion.div>
      )}

      {/* ── Cart Items ── */}
      <div className="space-y-3">
        <h2 className="font-black text-gray-900">
          Items ({itemCount})
        </h2>
        <AnimatePresence>
          {items.map((item) => (
            <CartItem key={item.productId} item={item} />
          ))}
        </AnimatePresence>
      </div>

      {/* ── Add more items ── */}
      {storeId && (
        <Link href={`/stores/${storeId}`}>
          <motion.div
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className="flex items-center justify-between p-4
                       bg-white border-2 border-dashed border-gray-200
                       rounded-2xl cursor-pointer hover:border-indigo-400
                       transition-all duration-200"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-100 rounded-xl
                              flex items-center justify-center">
                <Plus size={20} className="text-indigo-600" />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-sm">Add more items</p>
                <p className="text-xs text-gray-500">from {storeName}</p>
              </div>
            </div>
            <ChevronRight size={18} className="text-gray-400" />
          </motion.div>
        </Link>
      )}

      {/* ── Delivery Address ── */}
      <div id="address-section" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-black text-gray-900 flex items-center gap-2">
            <MapPin size={18} className="text-indigo-500" />
            Delivery Address
          </h2>
          <Link href="/profile">
            <span className="text-xs font-bold text-indigo-600 flex items-center gap-1">
              <Plus size={12} /> Add New
            </span>
          </Link>
        </div>

        {addresses.length === 0 ? (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-amber-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-bold text-amber-800">No saved addresses</p>
                <p className="text-xs text-amber-600">
                  <Link href="/profile" className="underline">Add an address</Link> to continue checkout
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {addresses.map((addr) => (
              <AddressCard
                key={addr._id}
                address={addr}
                selected={selectedAddress?._id === addr._id}
                onSelect={() => setSelectedAddress(addr)}
                showActions={false}
              />
            ))}
          </div>
        )}

        {/* Manual address if no saved addresses */}
        {addresses.length === 0 && (
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Enter delivery address manually..."
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl
                         text-sm font-medium focus:outline-none focus:border-indigo-400
                         transition-all"
              onChange={(e) => {
                if (e.target.value.length > 10) {
                  setSelectedAddress({
                    _id:         'manual',
                    fullAddress: e.target.value,
                    label:       'other',
                    lat:         12.9716,
                    lng:         77.5946
                  });
                }
              }}
            />
          </div>
        )}
      </div>

      {/* ── Cart Summary ── */}
      <CartSummary onCheckout={handleCheckout} />

      {/* ── Warning if address not selected ── */}
      {!selectedAddress && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-2 p-3 bg-amber-50
                     border border-amber-200 rounded-xl"
        >
          <AlertCircle size={16} className="text-amber-600 flex-shrink-0" />
          <p className="text-xs font-bold text-amber-800">
            Please select a delivery address to proceed
          </p>
        </motion.div>
      )}

      {/* ── Clear Cart Confirmation ── */}
      <ConfirmModal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={() => { clearCart(); setShowClearConfirm(false); }}
        title="Clear Cart?"
        message={`Remove all ${itemCount} items from ${storeName}?`}
        confirmText="Yes, Clear"
        cancelText="Keep Items"
        variant="danger"
      />
    </div>
  );
}