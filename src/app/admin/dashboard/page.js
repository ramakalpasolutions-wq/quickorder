'use client';

/**
 * Admin Dashboard Page
 * Real-time platform metrics, charts, alerts
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ShoppingBag, Users, Store, Bike,
  TrendingUp, AlertTriangle, RefreshCw
} from 'lucide-react';
import { adminAPI } from '../../../lib/api.js';
import StatsCard from '../../../components/admin/StatsCard.js';
import RevenueChart from '../../../components/admin/RevenueChart.js';
import OrdersChart from '../../../components/admin/OrdersChart.js';
import CategoryPieChart from '../../../components/admin/CategoryPieChart.js';
import HeatmapGrid from '../../../components/admin/HeatmapGrid.js';
import AlertCard from '../../../components/admin/AlertCard.js';
import DataTable from '../../../components/admin/DataTable.js';
import { StatusBadge } from '../../../components/ui/Badge.js';
import { formatPrice, formatDateTime, timeAgo } from '../../../lib/helpers.js';

export default function AdminDashboardPage() {
  const [data,       setData]       = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh,setLastRefresh]= useState(new Date());

  // ── Fetch dashboard data ──────────────────────────────────────────────────
  const fetchDashboard = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const result = await adminAPI.getDashboard();
      if (result.ok && result.data) {
        setData(result.data);
        setLastRefresh(new Date());
      }
    } catch (error) {
      console.error('fetchDashboard error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    // Auto refresh every 60 seconds
    const interval = setInterval(() => fetchDashboard(true), 60000);
    return () => clearInterval(interval);
  }, []);

  // ── Recent orders table columns ───────────────────────────────────────────
  const orderColumns = [
    {
      key:    'orderNumber',
      label:  'Order #',
      render: (val) => (
        <span className="font-black text-gray-900 text-xs">{val}</span>
      )
    },
    {
      key:    'storeId',
      label:  'Store',
      render: (val) => (
        <span className="text-sm font-semibold text-gray-700">
          {val?.name || '—'}
        </span>
      )
    },
    {
      key:    'customerId',
      label:  'Customer',
      render: (val) => (
        <span className="text-sm text-gray-600">{val?.name || '—'}</span>
      )
    },
    {
      key:    'totalAmount',
      label:  'Amount',
      render: (val) => (
        <span className="font-black text-indigo-600">{formatPrice(val)}</span>
      ),
      sortable: true
    },
    {
      key:    'status',
      label:  'Status',
      render: (val) => <StatusBadge status={val} />
    },
    {
      key:    'createdAt',
      label:  'Time',
      render: (val) => (
        <span className="text-xs text-gray-400">{timeAgo(val)}</span>
      ),
      sortable: true
    }
  ];

  return (
    <div className="space-y-6">

      {/* ── Page header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Last updated: {timeAgo(lastRefresh)}
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => fetchDashboard(true)}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-white
                     border border-gray-200 rounded-xl text-sm font-bold
                     text-gray-700 hover:border-indigo-400 transition-all shadow-sm"
        >
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </motion.button>
      </div>

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Today's Orders"
          value={data?.metrics?.todayOrders?.value ?? 0}
          icon={<ShoppingBag size={20} />}
          trend={data?.metrics?.todayOrders?.trend}
          color="indigo"
          loading={loading}
        />
        <StatsCard
          title="Today's Revenue"
          value={data?.metrics?.todayRevenue?.value ?? 0}
          format="currency"
          icon={<TrendingUp size={20} />}
          trend={data?.metrics?.todayRevenue?.trend}
          color="emerald"
          loading={loading}
        />
        <StatsCard
          title="Total Users"
          value={data?.metrics?.totalUsers?.value ?? 0}
          icon={<Users size={20} />}
          trend={data?.metrics?.totalUsers?.trend}
          color="purple"
          loading={loading}
        />
        <StatsCard
          title="Online Riders"
          value={data?.metrics?.onlineRiders?.value ?? 0}
          icon={<Bike size={20} />}
          color="amber"
          loading={loading}
        />
      </div>

      {/* ── Secondary stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Active Stores"
          value={data?.metrics?.activeStores?.value ?? 0}
          icon={<Store size={20} />}
          color="blue"
          loading={loading}
        />
        <StatsCard
          title="Pending Approvals"
          value={data?.pendingApprovals ?? 0}
          icon={<AlertTriangle size={20} />}
          color="red"
          loading={loading}
          onClick={() => window.location.href = '/stores?approved=false'}
        />
        <StatsCard
          title="Week Orders"
          value={data?.metrics?.weekOrders?.value ?? 0}
          icon={<ShoppingBag size={20} />}
          color="cyan"
          loading={loading}
        />
        <StatsCard
          title="Fraud Alerts"
          value={data?.fraudAlerts?.length ?? 0}
          icon={<AlertTriangle size={20} />}
          color="red"
          loading={loading}
        />
      </div>

      {/* ── Charts Row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <RevenueChart loading={loading} />
        <OrdersChart  loading={loading} />
      </div>

      {/* ── Charts Row 2 ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CategoryPieChart loading={loading} />
        <HeatmapGrid      loading={loading} />
      </div>

      {/* ── Fraud Alerts ── */}
      {(data?.fraudAlerts?.length > 0 || loading) && (
        <div>
          <h2 className="text-lg font-black text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle size={20} className="text-red-500" />
            Active Fraud Alerts
          </h2>
          <div className="space-y-3">
            {loading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />
              ))
            ) : (
              data?.fraudAlerts?.map((alert) => (
                <AlertCard
                  key={alert._id}
                  alert={alert}
                  onView={(a) => console.log('View alert:', a._id)}
                  onDismiss={(id) => console.log('Dismiss alert:', id)}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* ── Recent Orders Table ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black text-gray-900">Recent Orders</h2>
          <a href="/orders"
             className="text-sm font-bold text-indigo-600 hover:text-indigo-800">
            View All →
          </a>
        </div>
        <DataTable
          columns={orderColumns}
          data={data?.recentOrders || []}
          loading={loading}
          emptyMessage="No recent orders"
          onRowClick={(row) => window.location.href = `/orders?id=${row._id}`}
        />
      </div>

      {/* ── Top Stores ── */}
      {!loading && data?.topStores?.length > 0 && (
        <div>
          <h2 className="text-lg font-black text-gray-900 mb-4">
            🏆 Top Stores Today
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {data.topStores.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}
                  </span>
                  <p className="font-black text-gray-900 text-sm truncate">
                    {item.store?.name}
                  </p>
                </div>
                <p className="text-xs text-gray-500">
                  {item.orderCount} orders · {formatPrice(item.revenue)}
                </p>
                <span className="text-xs capitalize text-indigo-600 font-bold
                                 bg-indigo-50 px-2 py-0.5 rounded-full mt-2 inline-block">
                  {item.store?.category}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}