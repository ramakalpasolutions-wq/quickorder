'use client';

/**
 * Admin Orders Page - Full order management
 */

import { useState, useEffect, useCallback } from 'react';
import { Search } from 'lucide-react';
import { adminAPI } from '../../../lib/api.js';
import DataTable from '../../../components/admin/DataTable.js';
import { StatusBadge } from '../../../components/ui/Badge.js';
import { formatPrice, timeAgo } from '../../../lib/helpers.js';

export default function AdminOrdersPage() {
  const [orders,  setOrders]  = useState([]);
  const [counts,  setCounts]  = useState({});
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [status,  setStatus]  = useState('');

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = { limit: 20 };
      if (search) params.search = search;
      if (status) params.status = status;

      const result = await adminAPI.getOrders(params);
      if (result.ok && result.data) {
        setOrders(result.data.orders    || []);
        setCounts(result.data.statusCounts || {});
      }
    } catch {}
    finally { setLoading(false); }
  }, [search, status]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const STATUS_OPTIONS = [
    { id: '',                 label: 'All'          },
    { id: 'pending',          label: '⏳ Pending'   },
    { id: 'preparing',        label: '👨‍🍳 Preparing' },
    { id: 'out_for_delivery', label: '🚀 On Way'    },
    { id: 'delivered',        label: '✅ Delivered'  },
    { id: 'cancelled',        label: '❌ Cancelled'  }
  ];

  const columns = [
    {
      key:   'orderNumber',
      label: 'Order #',
      render:(val) => <span className="font-black text-xs text-gray-900">{val}</span>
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
      key:   'paymentMethod',
      label: 'Payment',
      render:(val) => (
        <span className="text-xs capitalize text-gray-600">
          {val === 'razorpay' ? '💳 Online' : val === 'wallet' ? '👛 Wallet' : '💵 COD'}
        </span>
      )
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900">Orders</h1>
        <p className="text-sm text-gray-500">
          {Object.values(counts).reduce((a,b) => a+b, 0)} total orders
        </p>
      </div>

      {/* Status chips */}
      <div className="flex flex-wrap gap-2">
        {STATUS_OPTIONS.map(opt => (
          <button
            key={opt.id}
            onClick={() => setStatus(opt.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all
              ${status === opt.id
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-white border border-gray-200 text-gray-600'
              }`}
          >
            {opt.label}
            {opt.id && counts[opt.id] ? ` (${counts[opt.id]})` : ''}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by order number..."
          className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200
                     rounded-xl text-sm focus:outline-none focus:border-indigo-400"
        />
      </div>

      <DataTable columns={columns} data={orders} loading={loading} emptyMessage="No orders found" emptyEmoji="📦"/>
    </div>
  );
}