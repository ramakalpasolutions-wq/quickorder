'use client';

/**
 * Admin Riders Page
 */

import { useState, useEffect, useCallback } from 'react';
import { Bike, Search } from 'lucide-react';
import { adminAPI } from '../../../lib/api.js';
import DataTable from '../../../components/admin/DataTable.js';
import StatsCard from '../../../components/admin/StatsCard.js';
import RiderScoreCard from '../../../components/admin/RiderScoreCard.js';
import { getRiderTier } from '../../../lib/riderScoring.js';
import toast from 'react-hot-toast';

export default function AdminRidersPage() {
  const [riders,  setRiders]  = useState([]);
  const [stats,   setStats]   = useState({});
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');

  const fetchRiders = useCallback(async () => {
    try {
      setLoading(true);
      const result = await adminAPI.getRiders({ search, limit: 20 });
      if (result.ok && result.data) {
        setRiders(result.data.riders || []);
        setStats(result.data.stats   || {});
      }
    } catch {}
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchRiders(); }, [fetchRiders]);

  const doAction = async (action, riderId, reason = '') => {
    try {
      const res = await fetch(`/api/admin/riders?id=${riderId}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action, reason })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Rider ${action}d`);
        fetchRiders();
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error('Action failed');
    }
  };

  const columns = [
    {
      key:   'userId',
      label: 'Rider',
      render:(val, row) => (
        <div>
          <p className="font-bold text-sm text-gray-900">{val?.name}</p>
          <p className="text-xs text-gray-500">+91 {val?.phone}</p>
        </div>
      )
    },
    {
      key:   'vehicleType',
      label: 'Vehicle',
      render:(val) => (
        <span className="text-sm capitalize">
          {val === 'bicycle'      ? '🚲' :
           val === 'scooty'       ? '🛵' :
           val === 'bike'         ? '🏍️' :
           val === 'three_wheeler'? '🛺' : '🚗'} {val?.replace('_',' ')}
        </span>
      )
    },
    {
      key:   'score',
      label: 'Score',
      render:(val) => {
        const tier = getRiderTier(val || 0);
        return (
          <div>
            <span className="font-black text-lg" style={{color: tier.color?.replace('text-','')}}>{val}</span>
            <p className="text-xs">{tier.label}</p>
          </div>
        );
      },
      sortable: true
    },
    {
      key:   'isOnline',
      label: 'Status',
      render:(val, row) => (
        <div className="space-y-1">
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
            val ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
          }`}>
            {val ? '🟢 Online' : '⚫ Offline'}
          </span>
          {row.isSuspended && (
            <p className="text-xs font-bold text-red-600">🚫 Suspended</p>
          )}
          {!row.isKycVerified && (
            <p className="text-xs font-bold text-amber-600">⏳ KYC Pending</p>
          )}
        </div>
      )
    },
    {
      key:   'totalDeliveries',
      label: 'Deliveries',
      render:(val) => <span className="font-bold">{(val||0).toLocaleString()}</span>,
      sortable: true
    },
    {
      key:   'acceptanceRate',
      label: 'Acceptance',
      render:(val) => <span className="font-bold">{val||0}%</span>,
      sortable: true
    },
    {
      key:   'fraudFlags',
      label: 'Flags',
      render:(val) => val > 0 ? (
        <span className="text-xs font-black text-red-600 bg-red-50
                         px-2 py-1 rounded-full">{val} ⚠️</span>
      ) : <span className="text-gray-400 text-xs">None</span>
    },
    {
      key:   '_id',
      label: 'Actions',
      render:(val, row) => (
        <div className="flex gap-1.5 flex-wrap">
          {!row.isKycVerified && (
            <button
              onClick={(e) => { e.stopPropagation(); doAction('verify_kyc', val); }}
              className="text-xs font-bold text-emerald-600 bg-emerald-50
                         px-2 py-1 rounded-lg hover:bg-emerald-100"
            >
              ✅ Verify KYC
            </button>
          )}
          {!row.isSuspended ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                const r = window.prompt('Reason for suspension:') || 'Policy violation';
                doAction('suspend', val, r);
              }}
              className="text-xs font-bold text-red-600 bg-red-50
                         px-2 py-1 rounded-lg hover:bg-red-100"
            >
              🚫 Suspend
            </button>
          ) : (
            <button
              onClick={(e) => { e.stopPropagation(); doAction('unsuspend', val); }}
              className="text-xs font-bold text-blue-600 bg-blue-50
                         px-2 py-1 rounded-lg hover:bg-blue-100"
            >
              ✅ Reinstate
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900">Riders</h1>
        <p className="text-sm text-gray-500">{stats.total || 0} total riders</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatsCard title="Total Riders"  value={stats.total||0}      icon={<Bike size={18}/>} color="indigo"  loading={loading}/>
        <StatsCard title="Online Now"    value={stats.online||0}     icon={<Bike size={18}/>} color="emerald" loading={loading}/>
        <StatsCard title="Suspended"     value={stats.suspended||0}  icon={<Bike size={18}/>} color="red"     loading={loading}/>
        <StatsCard title="KYC Pending"   value={stats.kycPending||0} icon={<Bike size={18}/>} color="amber"   loading={loading}/>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search riders..."
          className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200
                     rounded-xl text-sm focus:outline-none focus:border-indigo-400"
        />
      </div>

      <DataTable columns={columns} data={riders} loading={loading} emptyMessage="No riders found" emptyEmoji="🏍️"/>
    </div>
  );
}