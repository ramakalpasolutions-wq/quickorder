'use client';

/**
 * Regional Stores Page
 * View and manage stores in the region
 */

import { useState, useEffect } from 'react';
import { Search, Store } from 'lucide-react';
import { storesAPI } from '../../../lib/api.js';
import DataTable from '../../../components/admin/DataTable.js';
import { formatPrice, timeAgo } from '../../../lib/helpers.js';
import StatsCard from '../../../components/admin/StatsCard.js';

export default function RegionalStoresPage() {
  const [stores,  setStores]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        const r = await storesAPI.getAll({ search, limit: 20 });
        if (r.ok) setStores(r.data?.stores || []);
      } catch {}
      finally { setLoading(false); }
    };
    fetch();
  }, [search]);

  const columns = [
    {
      key:   'name',
      label: 'Store',
      render:(val, row) => (
        <div>
          <p className="font-bold text-sm text-gray-900">{val}</p>
          <p className="text-xs text-gray-500 capitalize">{row.category} · {row.city}</p>
        </div>
      )
    },
    {
      key:   'isOpen',
      label: 'Status',
      render:(val) => (
        <span className={`text-xs font-bold px-2 py-1 rounded-full ${
          val ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
        }`}>
          {val ? '🟢 Open' : '🔴 Closed'}
        </span>
      )
    },
    {
      key:   'rating',
      label: 'Rating',
      render:(val) => <span className="font-bold">⭐ {val?.toFixed(1) || '—'}</span>,
      sortable: true
    },
    {
      key:   'totalOrders',
      label: 'Orders',
      render:(val) => <span className="font-bold">{(val||0).toLocaleString()}</span>,
      sortable: true
    },
    {
      key:   'totalRevenue',
      label: 'Revenue',
      render:(val) => <span className="font-bold text-emerald-600">{formatPrice(val||0)}</span>,
      sortable: true
    },
    {
      key:   'isApproved',
      label: 'Approved',
      render:(val) => (
        <span className={`text-xs font-bold ${val ? 'text-emerald-600' : 'text-amber-600'}`}>
          {val ? '✅' : '⏳ Pending'}
        </span>
      )
    }
  ];

  const openStores   = stores.filter(s => s.isOpen).length;
  const closedStores = stores.filter(s => !s.isOpen).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <Store size={24} className="text-purple-500" />
          Regional Stores
        </h1>
        <p className="text-sm text-gray-500">{stores.length} stores in your region</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatsCard title="Total"    value={stores.length} color="indigo"  loading={loading} />
        <StatsCard title="Open"     value={openStores}    color="emerald" loading={loading} />
        <StatsCard title="Closed"   value={closedStores}  color="red"     loading={loading} />
        <StatsCard title="Pending"  value={stores.filter(s=>!s.isApproved).length} color="amber" loading={loading} />
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search stores..."
          className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200
                     rounded-xl text-sm focus:outline-none focus:border-indigo-400"
        />
      </div>

      <DataTable
        columns={columns}
        data={stores}
        loading={loading}
        emptyMessage="No stores found in your region"
        emptyEmoji="🏪"
      />
    </div>
  );
}