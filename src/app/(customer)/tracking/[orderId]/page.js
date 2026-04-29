'use client';

/**
 * Order Tracking Page
 * Real-time order status with map, rider info, and timeline
 */

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Phone, ArrowLeft, RefreshCw, Star } from 'lucide-react';
import { trackingAPI } from '../../../../lib/api.js';
import TrackingMap from '../../../../components/customer/TrackingMap.js';
import OrderTimeline from '../../../../components/customer/OrderTimeline.js';
import RatingModal from '../../../../components/customer/RatingModal.js';
import { StatusBadge } from '../../../../components/ui/Badge.js';
import { PageLoader } from '../../../../components/ui/Loader.js';
import { formatPrice, timeAgo } from '../../../../lib/helpers.js';
import Avatar from '../../../../components/ui/Avatar.js';
import Button from '../../../../components/ui/Button.js';

export default function TrackingPage() {
  const { orderId } = useParams();
  const router      = useRouter();

  const [tracking,    setTracking]    = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [showRating,  setShowRating]  = useState(false);
  const [error,       setError]       = useState(null);

  // ── Fetch tracking data ───────────────────────────────────────────────────
  const fetchTracking = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) setRefreshing(true);

      const result = await trackingAPI.getTracking(orderId);

      if (result.ok && result.data) {
        setTracking(result.data);
        setError(null);
      } else {
        setError(result.message || 'Failed to load tracking');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [orderId]);

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    fetchTracking(false);
  }, [fetchTracking]);

  // ── Auto-refresh every 30 seconds for active orders ───────────────────────
  useEffect(() => {
    if (!tracking) return;

    const terminal = ['delivered', 'cancelled', 'refunded'];
    if (terminal.includes(tracking.status)) return;

    const interval = setInterval(() => {
      fetchTracking(false);
    }, 30000);

    return () => clearInterval(interval);
  }, [tracking, fetchTracking]);

  if (loading) return <PageLoader text="Loading tracking..." />;

  if (error || !tracking) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <p className="text-5xl mb-4">📍</p>
        <h2 className="text-xl font-black text-gray-900 mb-2">Tracking Unavailable</h2>
        <p className="text-gray-500 mb-6">{error}</p>
        <Button onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-4 space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => router.back()}
            className="w-10 h-10 bg-white rounded-xl border border-gray-200
                       flex items-center justify-center shadow-sm"
          >
            <ArrowLeft size={18} className="text-gray-700" />
          </motion.button>
          <div>
            <h1 className="text-lg font-black text-gray-900">
              {tracking.orderNumber}
            </h1>
            <StatusBadge status={tracking.status} />
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => fetchTracking(true)}
          disabled={refreshing}
          className="w-10 h-10 bg-white rounded-xl border border-gray-200
                     flex items-center justify-center shadow-sm"
        >
          <RefreshCw
            size={16}
            className={`text-gray-600 ${refreshing ? 'animate-spin' : ''}`}
          />
        </motion.button>
      </div>

      {/* ── Map ── */}
      <TrackingMap
        order={tracking}
        riderLocation={tracking.rider?.location}
        onRefresh={() => fetchTracking(true)}
        refreshing={refreshing}
      />

      {/* ── Rider Info ── */}
      {tracking.rider && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-3">
            Your Rider
          </p>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar
                name={tracking.rider.name || 'Rider'}
                src={tracking.rider.avatarUrl}
                size="md"
                status="online"
              />
              <div>
                <p className="font-black text-gray-900">{tracking.rider.name}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Star size={12} className="text-amber-400 fill-amber-400" />
                  <span className="text-xs font-bold text-gray-600">
                    {tracking.rider.rating?.toFixed(1) || '4.5'}
                  </span>
                  <span className="text-gray-400 text-xs">·</span>
                  <span className="text-xs text-gray-500 capitalize">
                    {tracking.rider.vehicleType?.replace('_', ' ')}
                  </span>
                  {tracking.rider.vehicleNo && (
                    <>
                      <span className="text-gray-400 text-xs">·</span>
                      <span className="text-xs text-gray-500">
                        {tracking.rider.vehicleNo}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {tracking.rider.phone && (
              <a href={`tel:${tracking.rider.phone}`}>
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="w-11 h-11 bg-emerald-500 rounded-xl
                             flex items-center justify-center shadow-md
                             shadow-emerald-200"
                >
                  <Phone size={18} className="text-white" />
                </motion.div>
              </a>
            )}
          </div>
        </div>
      )}

      {/* ── Store Info ── */}
      {tracking.store && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Pickup From
              </p>
              <p className="font-black text-gray-900 mt-0.5">{tracking.store.name}</p>
              <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                📍 {tracking.store.address}
              </p>
            </div>
            {tracking.store.phone && (
              <a href={`tel:${tracking.store.phone}`}>
                <div className="w-10 h-10 bg-orange-100 rounded-xl
                                flex items-center justify-center">
                  <Phone size={16} className="text-orange-600" />
                </div>
              </a>
            )}
          </div>
        </div>
      )}

      {/* ── Order Timeline ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-4">
          Order Progress
        </p>
        <OrderTimeline
          order={{
            ...tracking,
            timeline: tracking.timeline
          }}
        />
      </div>

      {/* ── Delivery Destination ── */}
      {tracking.destination && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <p className="text-xs font-bold text-gray-500 uppercase mb-2">
            Deliver To
          </p>
          <p className="text-sm font-bold text-gray-900 line-clamp-2">
            📍 {tracking.destination.fullAddress}
          </p>
          {tracking.destination.landmark && (
            <p className="text-xs text-gray-500 mt-1">
              Near {tracking.destination.landmark}
            </p>
          )}
          {tracking.destination.instructions && (
            <p className="text-xs text-indigo-600 mt-1 font-medium">
              💬 {tracking.destination.instructions}
            </p>
          )}
        </div>
      )}

      {/* ── Order Summary ── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500">Total Amount</p>
            <p className="text-xl font-black text-indigo-600">
              {formatPrice(tracking.summary?.totalAmount)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Payment</p>
            <p className="text-sm font-bold text-gray-900 capitalize">
              {tracking.summary?.paymentMethod?.replace('_', ' ')}
            </p>
          </div>
        </div>
      </div>

      {/* ── Delivered: Rate order ── */}
      {tracking.isDelivered && !tracking.isRated && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Button
            onClick={() => setShowRating(true)}
            fullWidth
            size="lg"
            className="bg-gradient-to-r from-amber-400 to-orange-500
                       border-0 text-white shadow-lg shadow-amber-200"
          >
            ⭐ Rate Your Experience
          </Button>
        </motion.div>
      )}

      {/* ── Rating Modal ── */}
      <RatingModal
        isOpen={showRating}
        onClose={() => setShowRating(false)}
        order={{ _id: orderId, orderNumber: tracking.orderNumber, ...tracking }}
        onRated={() => fetchTracking(false)}
      />
    </div>
  );
}