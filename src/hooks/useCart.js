'use client';

/**
 * useCart Hook
 * Convenient wrapper around CartContext
 */

import { useCartContext } from '../context/CartContext.js';

export function useCart() {
  return useCartContext();
}

export default useCart;