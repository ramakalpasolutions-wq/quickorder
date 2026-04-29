'use client';

/**
 * Store Earnings Page
 */

import { useState, useEffect } from 'react';
import { storesAPI } from '../../../lib/api.js';
import EarningsChart from '../../../components/store/EarningsChart.js';
import StatsCard from '../../../components/admin/StatsCard.js';
import { formatPrice, formatDate } from '../../../lib/helpers.js';
import { DollarSign } from 'lucide-react';

export default function StoreEarningsPage() {
  const [storeId,  setStoreId]  = useState(null);
  const [earnings, setEarnings] = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [period,   setPeriod]   = useState('week');

  useEffect(() => {
    const getStore = async () => {
      const r = await storesAPI.getAll({ limit: 1 });
      if (r.ok && r.data?.stores?.[0]) setStoreId(r.data.stores[0]._id);
    };
    getStore();
  }, []);

  useEffect(() => {
    if (!storeId) return;
    const fetch = async () => {
      setLoading(true);
      const r = await storesAPI.getEarnings(storeId, { period });
      if (r.ok) setEarnings(r.data);
      setLoading(false);
    };
    fetch();
  }, [storeId, period]);

  const summary = earnings?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
            <DollarSign size={24} className="text-emerald-500" />
            Earnings
          </h1>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold"
        >
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="year">This Year</option>
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatsCard title="Gross Revenue"    value={summary.grossRevenue || 0}    format="currency" color="indigo"  loading={loading}/>
        <StatsCard title="Platform Commission" value={summary.commission || 0}   format="currency" color="amber"   loading={loading}/>
        <StatsCard title="Net Earnings"     value={summary.netRevenue   || 0}    format="currency" color="emerald" loading={loading}/>
        <StatsCard title="Total Orders"     value={summary.totalOrders  || 0}                      color="purple"  loading={loading}/>
      </div>

      <EarningsChart data={earnings?.dailyBreakdown} loading={loading} />

      {/* Settlements */}
      {earnings?.settlements?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="font-black text-gray-900 mb-4">Recent Settlements</h2>
          <div className="space-y-3">
            {earnings.settlements.map((s, i) => (
              <div key={i} className="flex items-center justify-between py-3
                                      border-b border-gray-50 last:border-0">
                <div>
                  <p className="font-bold text-sm">{formatDate(s.periodStart)} — {formatDate(s.periodEnd)}</p>
                  <p className="text-xs text-gray-500">{s.orderCount} orders</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-emerald-600">{formatPrice(s.netAmount)}</p>
                  <p className={`text-xs font-bold ${
                    s.status === 'completed' ? 'text-emerald-600' :
                    s.status === 'processing' ? 'text-amber-600' : 'text-gray-400'
                  }`}>{s.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}