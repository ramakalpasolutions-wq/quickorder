'use client';

/**
 * useDebounce Hook
 * Delays updating a value until after a specified delay
 * Used for search inputs to prevent excessive API calls
 */

import { useState, useEffect } from 'react';

/**
 * Debounce a value
 * @param {any} value - Value to debounce
 * @param {number} delay - Delay in milliseconds (default 300ms)
 * @returns Debounced value
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    // Set a timer to update debounced value after delay
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Clear timer if value changes before delay expires
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Debounce a callback function
 * @param {Function} callback - Function to debounce
 * @param {number} delay - Delay in ms
 * @returns Debounced function
 */
export function useDebounceCallback(callback, delay = 300) {
  const [timer, setTimer] = useState(null);

  const debouncedCallback = (...args) => {
    if (timer) clearTimeout(timer);

    const newTimer = setTimeout(() => {
      callback(...args);
    }, delay);

    setTimer(newTimer);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [timer]);

  return debouncedCallback;
}

export default useDebounce;