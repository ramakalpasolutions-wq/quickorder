'use client';

/**
 * useLocation Hook
 * Gets user's current GPS location
 * Handles permission requests and errors gracefully
 */

import { useState, useEffect, useCallback } from 'react';

export function useLocation() {
  const [location,       setLocation]       = useState(null);
  const [loading,        setLoading]        = useState(false);
  const [error,          setError]          = useState(null);
  const [permissionState, setPermissionState] = useState('prompt'); // prompt | granted | denied

  // ── Check permission on mount ─────────────────────────────────────────────
  useEffect(() => {
    if (!navigator?.permissions) return;

    navigator.permissions
      .query({ name: 'geolocation' })
      .then(result => {
        setPermissionState(result.state);

        result.onchange = () => {
          setPermissionState(result.state);
        };
      })
      .catch(() => {});
  }, []);

  // ── Get current location ──────────────────────────────────────────────────
  const getCurrentLocation = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!navigator?.geolocation) {
        const err = 'Geolocation is not supported by your browser';
        setError(err);
        reject(new Error(err));
        return;
      }

      setLoading(true);
      setError(null);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy
          };

          setLocation(loc);
          setLoading(false);
          setPermissionState('granted');
          resolve(loc);
        },
        (err) => {
          let errorMessage;
          switch (err.code) {
            case err.PERMISSION_DENIED:
              errorMessage = 'Location access denied. Please enable it in browser settings.';
              setPermissionState('denied');
              break;
            case err.POSITION_UNAVAILABLE:
              errorMessage = 'Location information is unavailable.';
              break;
            case err.TIMEOUT:
              errorMessage = 'Location request timed out.';
              break;
            default:
              errorMessage = 'Failed to get location.';
          }

          setError(errorMessage);
          setLoading(false);
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout:            10000, // 10 seconds
          maximumAge:         60000  // Cache for 1 minute
        }
      );
    });
  }, []);

  // ── Watch location (continuous updates) ───────────────────────────────────
  const watchLocation = useCallback((onUpdate) => {
    if (!navigator?.geolocation) return null;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const loc = {
          lat:      position.coords.latitude,
          lng:      position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed:    position.coords.speed,
          heading:  position.coords.heading
        };
        setLocation(loc);
        if (onUpdate) onUpdate(loc);
      },
      (err) => {
        console.error('Watch location error:', err.message);
      },
      {
        enableHighAccuracy: true,
        timeout:            5000,
        maximumAge:         10000
      }
    );

    return watchId;
  }, []);

  // ── Clear watch ───────────────────────────────────────────────────────────
  const clearWatch = useCallback((watchId) => {
    if (watchId && navigator?.geolocation) {
      navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  // ── Default Bangalore location (fallback) ─────────────────────────────────
  const defaultLocation = { lat: 12.9716, lng: 77.5946 }; // Bangalore center

  return {
    location:        location || defaultLocation,
    loading,
    error,
    permissionState,
    getCurrentLocation,
    watchLocation,
    clearWatch,
    hasLocation:     !!location
  };
}

export default useLocation;