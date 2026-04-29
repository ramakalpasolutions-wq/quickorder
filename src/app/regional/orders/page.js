'use client';

/**
 * Regional Orders Page
 */

import { useState, useEffect } from 'react';
import { ShoppingBag, Search } from 'lucide-react';
import { ordersAPI } from '../../../lib/api.js';
import DataTable from '../../../components/admin/DataTable.js';
import { StatusBadge } from '../../../components/ui/Badge.js';
import { formatPrice, timeAgo } from '../../../lib/helpers.js';
import StatsCard from '../../../components/admin/StatsCard.js';
import Tabs from '../../../components/ui/Tabs.js';

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'pending,accepted,preparing', label: '🔄 Active' },
  { id: 'delivered', label: '✅ Delivered' },
  { id: 'cancelled', label: '❌ Cancelled' }
];

export default function RegionalOrdersPage() {
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState('');
  const [search,  setSearch]  = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        const params = { limit: 20 };
        if (tab)    params.status = tab;
        if (search) params.search = search;

        const r = await ordersAPI.getAll(params);
        if (r.ok) setOrders(r.data?.orders || []);
      } catch {}
      finally { setLoading(false); }
    };
    fetch();
  }, [tab, search]);

  const columns = [
    {
      key:   'orderNumber',
      label: 'Order #',
      render:(val) => <span className="font-black text-xs">{val}</span>
    },
    {
      key:   'storeId',
      label: 'Store',
      render:(val) => <span className="text-sm font-semibold">{val?.name || '—'}</span>
    },
    {
      key:   'customerId',
      label: 'Customer',
      render:(val) => (
        <div>
          <p className="text-sm font-semibold">{val?.name}</p>
          <p className="text-xs text-gray-400">{val?.phone}</p>
        </div>
      )
    },
    {
      key:   'totalAmount',
      label: 'Amount',
      render:(val) => <span className="font-black text-indigo-600">{formatPrice(val)}</span>,
      sortable: true
    },
    {
      key:   'status',
      label: 'Status',
      render:(val) => <StatusBadge status={val} />
    },
    {
      key:   'createdAt',
      label: 'Time',
      render:(val) => <span className="text-xs text-gray-400">{timeAgo(val)}</span>,
      sortable: true
    }
  ];

  const deliveredCount = orders.filter(o => o.status === 'delivered').length;
  const activeCount    = orders.filter(o =>
    ['pending','accepted','preparing','out_for_delivery'].includes(o.status)
  ).length;
  const cancelledCount = orders.filter(o => o.status === 'cancelled').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <ShoppingBag size={24} className="text-purple-500" />
          Regional Orders
        </h1>
        <p className="text-sm text-gray-500">{orders.length} orders shown</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatsCard title="Active"    value={activeCount}    color="indigo"  loading={loading}/>
        <StatsCard title="Delivered" value={deliveredCount} color="emerald" loading={loading}/>
        <StatsCard title="Cancelled" value={cancelledCount} color="red"     loading={loading}/>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search orders..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200
                       rounded-xl text-sm focus:outline-none focus:border-indigo-400"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {STATUS_TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap
                         transition-all flex-shrink-0
                ${tab === t.id
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-white border border-gray-200 text-gray-600'
                }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <DataTable columns={columns} data={orders} loading={loading} emptyMessage="No orders found" emptyEmoji="📦"/>
    </div>
  );
}