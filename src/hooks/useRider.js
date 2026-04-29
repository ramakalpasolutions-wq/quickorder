'use client';

/**
 * useRider Hook
 * Manages rider-specific state and actions
 * Location updates, order acceptance, online/offline toggle
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { ridersAPI } from '../lib/api.js';
import { useAuth } from './useAuth.js';

export function useRider() {
  const { user } = useAuth();

  const [riderData,   setRiderData]   = useState(null);
  const [isOnline,    setIsOnline]    = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);
  const [loading,     setLoading]     = useState(false);
  const [earnings,    setEarnings]    = useState(null);

  // Watch ID for GPS tracking
  const watchIdRef = useRef(null);

  // ── Fetch rider data ───────────────────────────────────────────────────────
  useEffect(() => {
    if (user?.role === 'rider') {
      fetchRiderData();
    }
  }, [user]);

  const fetchRiderData = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const result = await ridersAPI.getById(user.userId);

      if (result.ok && result.data) {
        setRiderData(result.data);
        setIsOnline(result.data.isOnline);

        // Check for active order
        const active = result.data.activeOrder;
        if (active) setActiveOrder(active);
      }
    } catch (error) {
      console.error('fetchRiderData error:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // ── Toggle online status ──────────────────────────────────────────────────
  const toggleOnline = useCallback(async () => {
    if (!riderData?._id) return;

    const newStatus = !isOnline;

    try {
      // Optimistic update
      setIsOnline(newStatus);

      const result = await ridersAPI.toggleOnline(riderData._id, newStatus);

      if (!result.ok) {
        // Revert on failure
        setIsOnline(!newStatus);
      } else {
        if (newStatus) {
          // Start tracking location when going online
          startLocationTracking(riderData._id);
        } else {
          // Stop tracking when going offline
          stopLocationTracking();
        }
      }
    } catch {
      setIsOnline(!newStatus);
    }
  }, [isOnline, riderData]);

  // ── Start GPS location tracking ───────────────────────────────────────────
  const startLocationTracking = useCallback((riderId) => {
    if (!navigator?.geolocation) return;

    // Clear existing watch
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (position) => {
        const location = {
          lat:      position.coords.latitude,
          lng:      position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed:    position.coords.speed || 0,
          heading:  position.coords.heading || 0
        };

        // Send location to server
        try {
          await ridersAPI.updateLocation(riderId, location);
        } catch (err) {
          console.error('Location update failed:', err.message);
        }
      },
      (err) => {
        console.error('GPS error:', err.message);
      },
      {
        enableHighAccuracy: true,
        timeout:            10000,
        maximumAge:         5000
      }
    );
  }, []);

  // ── Stop GPS location tracking ────────────────────────────────────────────
  const stopLocationTracking = useCallback(() => {
    if (watchIdRef.current && navigator?.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // ── Cleanup on unmount ────────────────────────────────────────────────────
  useEffect(() => {
    return () => stopLocationTracking();
  }, [stopLocationTracking]);

  // ── Fetch earnings ────────────────────────────────────────────────────────
  const fetchEarnings = useCallback(async (period = 'today') => {
    if (!riderData?._id) return;

    try {
      const result = await ridersAPI.getEarnings(riderData._id, { period });
      if (result.ok) {
        setEarnings(result.data);
      }
    } catch (error) {
      console.error('fetchEarnings error:', error);
    }
  }, [riderData]);

  return {
    riderData,
    isOnline,
    activeOrder,
    loading,
    earnings,
    toggleOnline,
    fetchRiderData,
    fetchEarnings,
    startLocationTracking,
    stopLocationTracking,
    setActiveOrder
  };
}

export default useRider;