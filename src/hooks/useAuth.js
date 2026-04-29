'use client';

/**
 * useAuth Hook
 * Convenient wrapper around AuthContext
 * Use this hook in components instead of useAuthContext directly
 */

import { useAuthContext } from '../context/AuthContext.js';

export function useAuth() {
  return useAuthContext();
}

export default useAuth;