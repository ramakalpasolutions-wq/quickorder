'use client';

/**
 * Rider Home Page
 * Online/offline toggle, stats, order requests, incentives
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRider } from '../../../hooks/useRider.js';
import { useAuth } from '../../../hooks/useAuth.js';
import OrderRequest from '../../../components/rider/OrderRequest.js';
import EarningsCard from '../../../components/rider/EarningsCard.js';
import ScoreCard from '../../../components/rider/ScoreCard.js';
import IncentiveCard from '../../../components/rider/IncentiveCard.js';
import Switch from '../../../components/ui/Switch.js';
import { getRiderTier } from '../../../lib/riderScoring.js';
import { ridersAPI } from '../../../lib/api.js';

export default function RiderHomePage() {
  const { user }  = useAuth();
  const {
    riderData, isOnline, toggleOnline,
    activeOrder, fetchRiderData
  } = useRider();

  const [pendingRequest, setPendingRequest] = useState(null);
  const [earnings,       setEarnings]       = useState(null);
  const [loading,        setLoading]        = useState(false);

  useEffect(() => { fetchRiderData(); }, []);

  useEffect(() => {
    if (!riderData?._id) return;
    // Fetch today's earnings
    ridersAPI.getEarnings(riderData._id, { period: 'today' })
      .then(r => { if (r.ok) setEarnings(r.data?.summary); });
  }, [riderData]);

  // ── Simulate incoming order request for demo ──────────────────────────────
  const simulateRequest = () => {
    setPendingRequest({
      _id:          'demo_order_001',
      orderNumber:  'QD-DEMO-001',
      riderEarning: 65,
      storeId:      { name: 'Burger Palace' },
      riderToStoreKm:    1.8,
      deliveryDistanceKm:4.2,
      estimatedDeliveryMin: 35,
      items:        [{ name: 'Classic Burger', qty: 2 }],
      deliveryAddress: { fullAddress: 'Koramangala 5th Block, Bangalore' }
    });
  };

  const tier = riderData ? getRiderTier(riderData.score || 0) : null;

  const demoIncentives = [
    {
      name:          '10 Deliveries Today',
      description:   'Complete 10 orders today and earn a bonus',
      conditionValue:10,
      currentValue:  riderData?.totalDeliveries || 0,
      rewardAmount:  100,
      periodType:    'daily'
    },
    {
      name:          'Perfect Acceptance Rate',
      description:   'Maintain 90%+ acceptance rate this week',
      conditionValue:90,
      currentValue:  riderData?.acceptanceRate || 0,
      rewardAmount:  200,
      periodType:    'weekly'
    }
  ];

  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">
            Hey {user?.name?.split(' ')[0]}! 👋
          </h1>
          {tier && (
            <p className="text-sm font-bold text-gray-500 mt-0.5">
              {tier.label} · Score: {riderData?.score}
            </p>
          )}
        </div>

        {/* Online/Offline big toggle */}
        <div className={`
          flex flex-col items-center gap-1 px-4 py-3 rounded-2xl border-2
          transition-all duration-300
          ${isOnline
            ? 'bg-emerald-50 border-emerald-300'
            : 'bg-gray-50 border-gray-200'
          }
        `}>
          <Switch
            checked={isOnline}
            onChange={toggleOnline}
            color="emerald"
            size="md"
          />
          <span className={`text-xs font-black ${
            isOnline ? 'text-emerald-700' : 'text-gray-500'
          }`}>
            {isOnline ? '🟢 ONLINE' : '⚫ OFFLINE'}
          </span>
        </div>
      </div>

      {/* ── Status message ── */}
      <motion.div
        animate={{ opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 2, repeat: Infinity }}
        className={`
          p-4 rounded-2xl text-center font-bold text-sm
          ${isOnline
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-gray-100 text-gray-500 border border-gray-200'
          }
        `}
      >
        {isOnline
          ? '✅ You are online and will receive order requests'
          : '⚫ You are offline. Toggle to start receiving orders'
        }
      </motion.div>

      {/* ── Today's Earnings ── */}
      <EarningsCard
        earnings={{
          total:     earnings?.total     || 0,
          deliveries:earnings?.deliveries|| 0,
          base:      earnings?.base      || 0,
          distance:  earnings?.distance  || 0,
          incentive: earnings?.incentive || 0
        }}
        period="today"
      />

      {/* ── Score Card ── */}
      <ScoreCard score={riderData?.score || 0} scoreHistory={[]} />

      {/* ── Demo: Simulate order request button ── */}
      {isOnline && !pendingRequest && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={simulateRequest}
          className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600
                     text-white font-black rounded-2xl shadow-lg
                     shadow-indigo-200 text-sm"
        >
          🔔 Simulate Order Request (Demo)
        </motion.button>
      )}

      {/* ── Incentives ── */}
      <div className="space-y-3">
        <h2 className="font-black text-gray-900">🎁 Available Incentives</h2>
        {demoIncentives.map((inc, i) => (
          <IncentiveCard key={i} incentive={inc} />
        ))}
      </div>

      {/* ── Order Request Popup ── */}
      <AnimatePresence>
        {pendingRequest && (
          <OrderRequest
            order={pendingRequest}
            onAccept={(orderId) => {
              setPendingRequest(null);
              window.location.href = '/active-order';
            }}
            onReject={() => setPendingRequest(null)}
            timeoutSeconds={30}
          />
        )}
      </AnimatePresence>
    </div>
  );
}