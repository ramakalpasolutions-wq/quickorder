'use client';

/**
 * Regional Manager Dashboard
 * Shows region-specific stats, active stores, riders, alerts
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Store, Bike, ShoppingBag, RefreshCw } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth.js';
import StatsCard from '../../../components/admin/StatsCard.js';
import RevenueChart from '../../../components/admin/RevenueChart.js';
import HeatmapGrid from '../../../components/admin/HeatmapGrid.js';
import AlertCard from '../../../components/admin/AlertCard.js';
import DataTable from '../../../components/admin/DataTable.js';
import { StatusBadge } from '../../../components/ui/Badge.js';
import { formatPrice, timeAgo } from '../../../lib/helpers.js';

export default function RegionalDashboardPage() {
  const { user }  = useAuth();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [city,    setCity]    = useState('Bangalore');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch region-specific dashboard data
        const [ordersRes, storesRes, ridersRes] = await Promise.all([
          fetch('/api/admin/orders?limit=5', { credentials: 'include' }),
          fetch('/api/admin/stores?limit=5', { credentials: 'include' }),
          fetch('/api/riders?limit=5',       { credentials: 'include' })
        ]);

        const [orders, stores, riders] = await Promise.all([
          ordersRes.json(),
          storesRes.json(),
          ridersRes.json()
        ]);

        setData({
          recentOrders: orders.data?.orders   || [],
          activeStores: stores.data?.stores   || [],
          riders:       riders.data?.riders   || [],
          stats: {
            totalOrders:  orders.data?.pagination?.total || 0,
            activeStores: stores.data?.summary?.totalApproved || 0,
            onlineRiders: riders.data?.stats?.online || 0,
            revenue:      0
          }
        });
      } catch (error) {
        console.error('fetchData error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [city]);

  // ── Recent orders table columns ───────────────────────────────────────────
  const orderColumns = [
    {
      key:   'orderNumber',
      label: 'Order #',
      render:(val) => <span className="font-black text-xs">{val}</span>
    },
    {
      key:   'storeId',
      label: 'Store',
      render:(val) => <span className="text-sm">{val?.name || '—'}</span>
    },
    {
      key:   'totalAmount',
      label: 'Amount',
      render:(val) => <span className="font-bold text-indigo-600">{formatPrice(val)}</span>
    },
    {
      key:   'status',
      label: 'Status',
      render:(val) => <StatusBadge status={val} />
    },
    {
      key:   'createdAt',
      label: 'Time',
      render:(val) => <span className="text-xs text-gray-400">{timeAgo(val)}</span>
    }
  ];

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
            <MapPin size={24} className="text-purple-500" />
            Regional Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {user?.name} · {city}
          </p>
        </div>

        {/* City selector */}
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="px-3 py-2 bg-white border border-gray-200 rounded-xl
                     text-sm font-semibold focus:outline-none"
        >
          {['Bangalore', 'Mumbai', 'Delhi', 'Chennai', 'Hyderabad'].map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatsCard
          title="Active Stores"
          value={data?.stats?.activeStores || 0}
          icon={<Store size={18} />}
          color="indigo"
          loading={loading}
        />
        <StatsCard
          title="Online Riders"
          value={data?.stats?.onlineRiders || 0}
          icon={<Bike size={18} />}
          color="emerald"
          loading={loading}
        />
        <StatsCard
          title="Today Orders"
          value={data?.stats?.totalOrders || 0}
          icon={<ShoppingBag size={18} />}
          color="purple"
          loading={loading}
        />
        <StatsCard
          title="Today Revenue"
          value={data?.stats?.revenue || 0}
          format="currency"
          icon={<RefreshCw size={18} />}
          color="amber"
          loading={loading}
        />
      </div>

      {/* ── Charts ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <RevenueChart loading={loading} />
        <HeatmapGrid  loading={loading} />
      </div>

      {/* ── Recent Orders ── */}
      <div>
        <h2 className="text-lg font-black text-gray-900 mb-4">Recent Orders</h2>
        <DataTable
          columns={orderColumns}
          data={data?.recentOrders || []}
          loading={loading}
          emptyMessage="No recent orders"
          emptyEmoji="📦"
        />
      </div>

      {/* ── Active Stores Overview ── */}
      {!loading && data?.activeStores?.length > 0 && (
        <div>
          <h2 className="text-lg font-black text-gray-900 mb-4">Active Stores</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.activeStores.slice(0, 6).map((store) => (
              <motion.div
                key={store._id}
                whileHover={{ y: -2 }}
                className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="font-black text-gray-900 text-sm truncate">
                    {store.name}
                  </p>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    store.isOpen
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {store.isOpen ? '🟢' : '🔴'}
                  </span>
                </div>
                <p className="text-xs text-gray-500 capitalize">{store.category}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs font-bold text-amber-600">
                    ⭐ {store.rating}
                  </span>
                  <span className="text-xs text-gray-400">
                    · {store.totalOrders || 0} orders
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}