'use client';

/**
 * Regional Riders Page
 * Fixed: import getRiderTier from riderScoring.js (pure, no mongoose)
 * NOT from riderScoring.server.js
 */

import { useState, useEffect } from 'react';
import { Search, Bike } from 'lucide-react';
import { ridersAPI } from '../../../lib/api.js';
import DataTable from '../../../components/admin/DataTable.js';
import StatsCard from '../../../components/admin/StatsCard.js';

// ✅ Safe — riderScoring.js has NO mongoose imports
import { getRiderTier } from '../../../lib/riderScoring.js';

export default function RegionalRidersPage() {
  const [riders,  setRiders]  = useState([]);
  const [stats,   setStats]   = useState({});
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');

  useEffect(() => {
    const fetchRiders = async () => {
      try {
        setLoading(true);
        const r = await ridersAPI.getAll({ search, limit: 20 });
        if (r.ok) {
          setRiders(r.data?.riders || []);
          setStats(r.data?.stats   || {});
        }
      } catch (err) {
        console.error('fetchRiders error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRiders();
  }, [search]);

  const columns = [
    {
      key:   'userId',
      label: 'Rider',
      render:(val) => (
        <div>
          <p className="font-bold text-sm">{val?.name || '—'}</p>
          <p className="text-xs text-gray-500">+91 {val?.phone}</p>
        </div>
      )
    },
    {
      key:   'vehicleType',
      label: 'Vehicle',
      render:(val) => (
        <span className="text-sm capitalize">
          {val === 'bicycle'       ? '🚲' :
           val === 'scooty'        ? '🛵' :
           val === 'bike'          ? '🏍️':
           val === 'three_wheeler' ? '🛺' : '🚗'
          } {val?.replace('_', ' ')}
        </span>
      )
    },
    {
      key:      'score',
      label:    'Score',
      sortable: true,
      render:   (val) => {
        const tier = getRiderTier(val || 0);
        return (
          <div>
            <span className={`font-black text-lg ${tier.color}`}>{val}</span>
            <p className="text-xs text-gray-500">{tier.label}</p>
          </div>
        );
      }
    },
    {
      key:   'isOnline',
      label: 'Status',
      render:(val, row) => (
        <div className="space-y-0.5">
          <span className={`text-xs font-bold ${val ? 'text-emerald-600' : 'text-gray-500'}`}>
            {val ? '🟢 Online' : '⚫ Offline'}
          </span>
          {row.isSuspended && (
            <p className="text-xs font-bold text-red-600">🚫 Suspended</p>
          )}
        </div>
      )
    },
    {
      key:      'totalDeliveries',
      label:    'Deliveries',
      sortable: true,
      render:   (val) => <span className="font-bold">{(val || 0).toLocaleString()}</span>
    },
    {
      key:   'avgRating',
      label: 'Rating',
      render:(val) => (
        <span className="font-bold text-amber-600">
          ⭐ {val?.toFixed(1) || '—'}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <Bike size={24} className="text-purple-500" />
          Regional Riders
        </h1>
        <p className="text-sm text-gray-500">{stats.total || 0} riders in your region</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatsCard title="Total"     value={stats.total     || 0} color="indigo"  loading={loading} />
        <StatsCard title="Online"    value={stats.online    || 0} color="emerald" loading={loading} />
        <StatsCard title="Suspended" value={stats.suspended || 0} color="red"     loading={loading} />
        <StatsCard title="Avg Score" value={Math.round(stats.avgScore || 0)} color="purple" loading={loading} />
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search riders by name or phone..."
          className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-indigo-400 transition-all"
        />
      </div>

      <DataTable
        columns={columns}
        data={riders}
        loading={loading}
        emptyMessage="No riders found in your region"
        emptyEmoji="🏍️"
      />
    </div>
  );
}