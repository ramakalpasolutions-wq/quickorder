'use client';

/**
 * Toast Helper
 * Wrapper around react-hot-toast with custom styled toasts
 * Provides order-specific and action-specific toast functions
 */

import toast from 'react-hot-toast';

// ─── Base toast functions ─────────────────────────────────────────────────────
export const showToast = {
  success: (msg, options = {}) => toast.success(msg, {
    duration: 2500,
    ...options
  }),

  error: (msg, options = {}) => toast.error(msg, {
    duration: 4000,
    ...options
  }),

  loading: (msg, options = {}) => toast.loading(msg, {
    ...options
  }),

  dismiss: (toastId) => toast.dismiss(toastId),

  // ── Custom styled toasts ─────────────────────────────────────────────────

  orderPlaced: () => toast.success('🎉 Order placed successfully!', {
    duration: 3000,
    style: {
      background: '#10b981',
      color: '#fff',
      fontWeight: '600'
    }
  }),

  orderCancelled: () => toast('❌ Order cancelled', {
    duration: 3000,
    style: {
      background: '#6b7280',
      color: '#fff'
    }
  }),

  addedToCart: (itemName) => toast.success(`${itemName} added! 🛒`, {
    duration: 1500,
    position: 'bottom-center'
  }),

  promoApplied: (discount) => toast.success(`Promo applied! Saved ₹${discount} 🎟️`, {
    duration: 3000
  }),

  locationError: () => toast.error('Could not get your location. Please enable GPS.', {
    duration: 4000
  }),

  paymentSuccess: () => toast.success('💳 Payment successful!', {
    duration: 3000,
    style: {
      background: '#10b981',
      color: '#fff',
      fontWeight: '700',
      fontSize: '15px'
    }
  }),

  paymentFailed: () => toast.error('Payment failed. Please try again.', {
    duration: 5000
  }),

  copied: (text = 'Copied!') => toast.success(`📋 ${text}`, {
    duration: 1500,
    position: 'bottom-center'
  }),

  offline: () => toast.error('You are offline. Check your connection.', {
    duration: Infinity,
    id: 'offline-toast'
  }),

  online: () => {
    toast.dismiss('offline-toast');
    toast.success('Back online! ✅', { duration: 2000 });
  }
};

// ─── Promise toast wrapper ────────────────────────────────────────────────────
export function toastPromise(promise, messages = {}) {
  return toast.promise(promise, {
    loading: messages.loading || 'Processing...',
    success: messages.success || 'Done!',
    error:   messages.error   || 'Something went wrong'
  });
}

export default showToast;