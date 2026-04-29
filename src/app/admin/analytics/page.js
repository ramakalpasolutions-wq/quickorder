'use client';

/**
 * Admin Analytics Page
 */

import { useState, useEffect } from 'react';
import { adminAPI } from '../../../lib/api.js';
import RevenueChart from '../../../components/admin/RevenueChart.js';
import OrdersChart from '../../../components/admin/OrdersChart.js';
import CategoryPieChart from '../../../components/admin/CategoryPieChart.js';
import StatsCard from '../../../components/admin/StatsCard.js';
import { formatPrice } from '../../../lib/helpers.js';
import { TrendingUp } from 'lucide-react';

export default function AdminAnalyticsPage() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [period,  setPeriod]  = useState('30');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const result = await adminAPI.getAnalytics({ period });
        if (result.ok) setData(result.data);
      } catch {}
      finally { setLoading(false); }
    };
    fetchAnalytics();
  }, [period]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-500">Platform performance overview</p>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="px-3 py-2 bg-white border border-gray-200 rounded-xl
                     text-sm font-semibold focus:outline-none"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard title="Total Revenue" value={data?.summary?.totalRevenue || 0} format="currency" icon={<TrendingUp size={18}/>} color="emerald" loading={loading}/>
        <StatsCard title="Total Orders"  value={data?.summary?.totalOrders  || 0} icon={<TrendingUp size={18}/>} color="indigo"  loading={loading}/>
        <StatsCard title="New Users"     value={data?.summary?.newUsers     || 0} icon={<TrendingUp size={18}/>} color="purple"  loading={loading}/>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <RevenueChart loading={loading} />
        <CategoryPieChart loading={loading} />
      </div>

      <OrdersChart loading={loading} />

      {/* Cancellation rate */}
      {data?.cancellationRate !== undefined && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h3 className="font-black text-gray-900 mb-2">Cancellation Rate</h3>
          <div className="flex items-center gap-4">
            <span className="text-4xl font-black text-red-500">
              {data.cancellationRate}%
            </span>
            <p className="text-sm text-gray-500">
              {data.cancellationRate < 5
                ? '✅ Excellent! Below industry average'
                : data.cancellationRate < 15
                ? '⚠️ Average — room for improvement'
                : '❌ High — needs attention'
              }
            </p>
          </div>
        </div>
      )}
    </div>
  );
}