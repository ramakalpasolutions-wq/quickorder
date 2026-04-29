'use client';

/**
 * Authentication Context
 * Manages user authentication state globally
 * Provides login, logout, and user data to all components
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { authAPI, usersAPI } from '../lib/api.js';

// ─── Context Creation ─────────────────────────────────────────────────────────
const AuthContext = createContext(null);

// ─── Role-based redirect paths ────────────────────────────────────────────────
const ROLE_REDIRECTS = {
  customer:         '/home',
  store_owner:      '/store/dashboard',
  rider:            '/rider/home',
  super_admin:      '/admin/dashboard',
  national_head:    '/admin/dashboard',
  zonal_head:       '/admin/dashboard',
  regional_manager: '/regional/dashboard',
  area_manager:     '/regional/dashboard',
  support_agent:    '/support/dashboard'
};

// ─── Provider Component ───────────────────────────────────────────────────────
export function AuthProvider({ children }) {
  // ── State ──────────────────────────────────────────────────────────────────
  const [user,        setUser]        = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [otpSent,     setOtpSent]     = useState(false);
  const [otpPhone,    setOtpPhone]    = useState('');
  const [sendingOTP,  setSendingOTP]  = useState(false);
  const [verifying,   setVerifying]   = useState(false);

  const router = useRouter();

  // ── Load user on mount ────────────────────────────────────────────────────
  // Check if user is already logged in via stored session
  useEffect(() => {
    loadUser();
  }, []);

  /**
   * Load current user from API
   * Called on app mount to restore session
   */
  const loadUser = useCallback(async () => {
    try {
      setLoading(true);
      // Try to get current user - will fail if not logged in
      const result = await usersAPI.getMe();

      if (result.ok && result.data) {
        setUser(result.data);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Send OTP ──────────────────────────────────────────────────────────────
  /**
   * Send OTP to phone number
   * @param {string} phone - 10 digit phone number
   */
  const sendOTP = useCallback(async (phone) => {
    if (!phone || phone.length !== 10) {
      toast.error('Please enter a valid 10-digit phone number');
      return { success: false };
    }

    try {
      setSendingOTP(true);
      const result = await authAPI.sendOTP(phone);

      if (result.ok) {
        setOtpPhone(phone);
        setOtpSent(true);
        toast.success(result.message || 'OTP sent successfully!');
        return { success: true };
      } else {
        toast.error(result.message || 'Failed to send OTP');
        return { success: false, error: result.message };
      }
    } catch (error) {
      toast.error('Network error. Please try again.');
      return { success: false, error: error.message };
    } finally {
      setSendingOTP(false);
    }
  }, []);

  // ── Verify OTP ────────────────────────────────────────────────────────────
  /**
   * Verify OTP and log in user
   * @param {string} otp - 6 digit OTP
   * @param {string} name - User name (for registration)
   * @param {string} role - User role (for registration)
   */
  const verifyOTP = useCallback(async (otp, name = null, role = null) => {
    if (!otp || otp.length !== 6) {
      toast.error('Please enter the 6-digit OTP');
      return { success: false };
    }

    try {
      setVerifying(true);

      const payload = { phone: otpPhone, otp };
      if (name) payload.name = name;
      if (role) payload.role = role;

      const result = await authAPI.verifyOTP(otpPhone, otp);

      if (result.ok && result.data) {
        const loggedInUser = result.data.user;
        setUser(loggedInUser);
        setOtpSent(false);
        setOtpPhone('');

        toast.success(`Welcome${loggedInUser.name ? `, ${loggedInUser.name.split(' ')[0]}` : ''}! 👋`);

        // Redirect based on role
        const redirectPath = ROLE_REDIRECTS[loggedInUser.role] || '/home';
        router.push(redirectPath);

        return { success: true, user: loggedInUser };
      } else {
        toast.error(result.message || 'Invalid OTP. Please try again.');
        return { success: false, error: result.message };
      }
    } catch (error) {
      toast.error('Verification failed. Please try again.');
      return { success: false, error: error.message };
    } finally {
      setVerifying(false);
    }
  }, [otpPhone, router]);

  // ── Logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch {
      // Continue logout even if API fails
    } finally {
      setUser(null);
      setOtpSent(false);
      setOtpPhone('');
      toast.success('Logged out successfully');
      router.push('/login');
    }
  }, [router]);

  // ── Update user in context ────────────────────────────────────────────────
  const updateUser = useCallback((updatedData) => {
    setUser(prev => prev ? { ...prev, ...updatedData } : null);
  }, []);

  // ── Reset OTP state ───────────────────────────────────────────────────────
  const resetOTP = useCallback(() => {
    setOtpSent(false);
    setOtpPhone('');
  }, []);

  // ── Computed Values ───────────────────────────────────────────────────────
  const isLoggedIn      = !!user;
  const isAdmin         = ['super_admin','national_head','zonal_head',
                           'regional_manager','area_manager'].includes(user?.role);
  const isStoreOwner    = user?.role === 'store_owner';
  const isRider         = user?.role === 'rider';
  const isCustomer      = user?.role === 'customer';
  const isSupportAgent  = user?.role === 'support_agent';

  // ── Context Value ─────────────────────────────────────────────────────────
  const value = {
    // State
    user,
    loading,
    otpSent,
    otpPhone,
    sendingOTP,
    verifying,

    // Actions
    sendOTP,
    verifyOTP,
    logout,
    updateUser,
    resetOTP,
    loadUser,

    // Computed
    isLoggedIn,
    isAdmin,
    isStoreOwner,
    isRider,
    isCustomer,
    isSupportAgent
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within AuthProvider');
  }
  return context;
}

export default AuthContext;