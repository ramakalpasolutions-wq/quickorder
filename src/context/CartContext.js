'use client';

/**
 * Cart Context
 * Only imports PURE functions from vehicleAssignment.js
 * Never imports mongoose or server-only modules
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';

// ✅ Safe — only pure calculation functions, no mongoose
import {
  assignVehicle,
  calculateOrderWeight,
  calculateOrderVolume
} from '../lib/vehicleAssignment.js';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'qd_cart';

export function CartProvider({ children }) {
  const [items,         setItems]         = useState([]);
  const [storeId,       setStoreId]       = useState(null);
  const [storeName,     setStoreName]     = useState('');
  const [storeCategory, setStoreCategory] = useState('');
  const [promoCode,     setPromoCode]     = useState(null);
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [deliveryFee,   setDeliveryFee]   = useState(25);
  const [platformFee]                     = useState(5);
  const [loading,       setLoading]       = useState(false);

  // ── Load from localStorage ────────────────────────────────────────────────
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setItems(parsed.items           || []);
        setStoreId(parsed.storeId       || null);
        setStoreName(parsed.storeName   || '');
        setStoreCategory(parsed.storeCategory || '');
        setPromoCode(parsed.promoCode   || null);
        setPromoDiscount(parsed.promoDiscount || 0);
        setDeliveryFee(parsed.deliveryFee     || 25);
      }
    } catch {
      clearCart();
    }
  }, []);

  // ── Persist to localStorage ───────────────────────────────────────────────
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({
        items, storeId, storeName, storeCategory,
        promoCode, promoDiscount, deliveryFee
      }));
    } catch {}
  }, [items, storeId, storeName, storeCategory, promoCode, promoDiscount, deliveryFee]);

  // ── Add item ──────────────────────────────────────────────────────────────
  const addItem = useCallback((product, store) => {
    if (storeId && storeId !== store._id?.toString()) {
      return {
        success:  false,
        conflict: true,
        message:  `Your cart has items from ${storeName}. Clear cart to add from ${store.name}?`
      };
    }

    setItems(prev => {
      const existingIdx = prev.findIndex(
        item => item.productId === product._id?.toString()
      );

      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          qty:     updated[existingIdx].qty + 1,
          subtotal:(updated[existingIdx].qty + 1) * updated[existingIdx].price
        };
        return updated;
      }

      return [...prev, {
        productId:  product._id?.toString(),
        name:       product.name,
        price:      product.price,
        mrp:        product.mrp,
        qty:        1,
        weightKg:   product.weightKg  || 0.5,
        imageEmoji: product.imageEmoji|| '📦',
        imageUrl:   product.imageUrl  || null,
        dimensions: product.dimensions,
        subtotal:   product.price,
        isVeg:      product.isVeg
      }];
    });

    if (!storeId) {
      setStoreId(store._id?.toString());
      setStoreName(store.name);
      setStoreCategory(store.category);
      setDeliveryFee(store.deliveryFee || 25);
    }

    toast.success(`${product.name} added! 🛒`, { duration: 1500 });
    return { success: true };
  }, [storeId, storeName]);

  // ── Remove item ───────────────────────────────────────────────────────────
  const removeItem = useCallback((productId) => {
    setItems(prev => {
      const updated = prev.filter(item => item.productId !== productId);
      if (updated.length === 0) {
        setStoreId(null);
        setStoreName('');
        setStoreCategory('');
        setPromoCode(null);
        setPromoDiscount(0);
      }
      return updated;
    });
  }, []);

  // ── Update quantity ───────────────────────────────────────────────────────
  const updateQty = useCallback((productId, qty) => {
    if (qty <= 0)  { removeItem(productId); return; }
    if (qty > 10)  { toast.error('Maximum 10 units per item'); return; }

    setItems(prev => prev.map(item =>
      item.productId === productId
        ? { ...item, qty, subtotal: qty * item.price }
        : item
    ));
  }, [removeItem]);

  // ── Clear cart ────────────────────────────────────────────────────────────
  const clearCart = useCallback(() => {
    setItems([]);
    setStoreId(null);
    setStoreName('');
    setStoreCategory('');
    setPromoCode(null);
    setPromoDiscount(0);
    setDeliveryFee(25);
    try { localStorage.removeItem(CART_STORAGE_KEY); } catch {}
  }, []);

  // ── Apply promo code ──────────────────────────────────────────────────────
  const applyPromo = useCallback(async (code) => {
    if (!code) return { success: false };
    try {
      setLoading(true);
      const response = await fetch('/api/cart', {
        method:      'POST',
        headers:     { 'Content-Type': 'application/json' },
        credentials: 'include',
        body:        JSON.stringify({ action: 'promo', code, subtotal })
      });
      const data = await response.json();

      if (data.success) {
        setPromoCode(code.toUpperCase());
        setPromoDiscount(data.data?.discount || 0);
        toast.success(`Promo applied! Saved ₹${data.data?.discount}`);
        return { success: true, discount: data.data?.discount };
      }

      toast.error(data.message || 'Invalid promo code');
      return { success: false };
    } catch {
      toast.error('Failed to apply promo code');
      return { success: false };
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Remove promo ──────────────────────────────────────────────────────────
  const removePromo = useCallback(() => {
    setPromoCode(null);
    setPromoDiscount(0);
    toast.success('Promo code removed');
  }, []);

  // ── Computed values ───────────────────────────────────────────────────────
  const itemCount      = items.reduce((sum, i) => sum + i.qty, 0);
  const subtotal       = items.reduce((sum, i) => sum + i.subtotal, 0);
  const totalWeightKg  = calculateOrderWeight(items);
  const totalVolumeCm3 = calculateOrderVolume(items);
  const vehicleType    = items.length > 0
    ? assignVehicle(totalWeightKg, totalVolumeCm3)
    : null;
  const total          = subtotal + deliveryFee + platformFee - promoDiscount;
  const isEmpty        = items.length === 0;

  const value = {
    items, storeId, storeName, storeCategory,
    promoCode, promoDiscount, deliveryFee, platformFee, loading,
    itemCount, subtotal, total, totalWeightKg, totalVolumeCm3,
    vehicleType, isEmpty,
    addItem, removeItem, updateQty, clearCart,
    applyPromo, removePromo, setDeliveryFee
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCartContext() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCartContext must be used within CartProvider');
  return context;
}

export default CartContext;