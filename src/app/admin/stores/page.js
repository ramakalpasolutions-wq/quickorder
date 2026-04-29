'use client';

/**
 * Admin Stores Page
 * Approve, suspend, feature stores
 */

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Store, Search, CheckCircle, XCircle, Star } from 'lucide-react';
import { adminAPI } from '../../../lib/api.js';
import DataTable from '../../../components/admin/DataTable.js';
import StatsCard from '../../../components/admin/StatsCard.js';
import Badge from '../../../components/ui/Badge.js';
import { ConfirmModal } from '../../../components/ui/Modal.js';
import { formatPrice, timeAgo } from '../../../lib/helpers.js';
import toast from 'react-hot-toast';

export default function AdminStoresPage() {
  const [stores,    setStores]    = useState([]);
  const [summary,   setSummary]   = useState({});
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [category,  setCategory]  = useState('');
  const [approved,  setApproved]  = useState('');
  const [total,     setTotal]     = useState(0);
  const [confirmAction, setConfirmAction] = useState(null);

  const fetchStores = useCallback(async () => {
    try {
      setLoading(true);
      const params = { limit: 20 };
      if (search)   params.search   = search;
      if (category) params.category = category;
      if (approved !== '') params.isApproved = approved;

      const result = await adminAPI.getStores(params);
      if (result.ok && result.data) {
        setStores(result.data.stores || []);
        setSummary(result.data.summary || {});
        setTotal(result.data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('fetchStores error:', error);
    } finally {
      setLoading(false);
    }
  }, [search, category, approved]);

  useEffect(() => { fetchStores(); }, [fetchStores]);

  const handleAction = async (action, storeId) => {
    try {
      const result = await adminAPI.approveStore(storeId);
      if (result.ok) {
        toast.success(`Store ${action} successful`);
        fetchStores();
      } else {
        toast.error(result.message || 'Action failed');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setConfirmAction(null);
    }
  };

  const doAction = async (action, storeId) => {
    try {
      const response = await fetch(`/api/admin/stores?id=${storeId}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action })
      });
      const data = await response.json();
      if (data.success) {
        toast.success(`Store ${action}d successfully`);
        fetchStores();
      } else {
        toast.error(data.message);
      }
    } catch {
      toast.error('Action failed');
    }
  };

  const columns = [
    {
      key:   'name',
      label: 'Store',
      render:(val, row) => (
        <div>
          <p className="font-bold text-gray-900 text-sm">{val}</p>
          <p className="text-xs text-gray-500">{row.city}</p>
          <p className="text-xs text-gray-400">{row.ownerId?.name}</p>
        </div>
      )
    },
    {
      key:   'category',
      label: 'Category',
      render:(val) => (
        <span className="text-xs font-bold px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 capitalize">
          {val === 'food'     ? '🍔 Food'     :
           val === 'grocery'  ? '🛒 Grocery'  :
           val === 'pharmacy' ? '💊 Pharmacy' : '📦 Courier'}
        </span>
      )
    },
    {
      key:   'isApproved',
      label: 'Status',
      render:(val, row) => (
        <div className="flex flex-col gap-1">
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full w-fit ${
            val ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
          }`}>
            {val ? '✅ Approved' : '⏳ Pending'}
          </span>
          {!row.isActive && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full w-fit
                             bg-red-100 text-red-700">
              ❌ Suspended
            </span>
          )}
        </div>
      )
    },
    {
      key:   'rating',
      label: 'Rating',
      render:(val, row) => (
        <div>
          <span className="font-black text-amber-600">⭐ {val?.toFixed(1) || '—'}</span>
          <p className="text-xs text-gray-400">{row.totalRatings} reviews</p>
        </div>
      ),
      sortable: true
    },
    {
      key:   'totalOrders',
      label: 'Orders',
      render:(val) => (
        <span className="font-bold text-gray-700">{(val || 0).toLocaleString()}</span>
      ),
      sortable: true
    },
    {
      key:   'totalRevenue',
      label: 'Revenue',
      render:(val) => (
        <span className="font-bold text-emerald-600">{formatPrice(val || 0)}</span>
      ),
      sortable: true
    },
    {
      key:   '_id',
      label: 'Actions',
      render:(val, row) => (
        <div className="flex flex-wrap gap-1.5">
          {!row.isApproved && (
            <button
              onClick={(e) => { e.stopPropagation(); doAction('approve', val); }}
              className="text-xs font-bold text-emerald-600 bg-emerald-50
                         px-2 py-1 rounded-lg hover:bg-emerald-100 transition-colors"
            >
              ✅ Approve
            </button>
          )}
          {row.isActive && row.isApproved && (
            <button
              onClick={(e) => { e.stopPropagation(); doAction('suspend', val); }}
              className="text-xs font-bold text-red-600 bg-red-50
                         px-2 py-1 rounded-lg hover:bg-red-100 transition-colors"
            >
              🚫 Suspend
            </button>
          )}
          {!row.isActive && (
            <button
              onClick={(e) => { e.stopPropagation(); doAction('unsuspend', val); }}
              className="text-xs font-bold text-blue-600 bg-blue-50
                         px-2 py-1 rounded-lg hover:bg-blue-100 transition-colors"
            >
              ✅ Reinstate
            </button>
          )}
          {!row.isFeatured ? (
            <button
              onClick={(e) => { e.stopPropagation(); doAction('feature', val); }}
              className="text-xs font-bold text-amber-600 bg-amber-50
                         px-2 py-1 rounded-lg hover:bg-amber-100 transition-colors"
            >
              ⭐ Feature
            </button>
          ) : (
            <button
              onClick={(e) => { e.stopPropagation(); doAction('unfeature', val); }}
              className="text-xs font-bold text-gray-600 bg-gray-100
                         px-2 py-1 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Unfeature
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-black text-gray-900">Stores</h1>
        <p className="text-sm text-gray-500">{total} total stores</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatsCard title="Total Stores"    value={total}                  icon={<Store size={18}/>}       color="indigo"  loading={loading} />
        <StatsCard title="Approved"        value={summary.totalApproved||0}icon={<CheckCircle size={18}/>} color="emerald" loading={loading} />
        <StatsCard title="Pending Review"  value={summary.totalPending||0} icon={<XCircle size={18}/>}    color="amber"   loading={loading} />
        <StatsCard title="Featured"        value={0}                       icon={<Star size={18}/>}        color="purple"  loading={loading} />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search stores..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200
                       rounded-xl text-sm focus:outline-none focus:border-indigo-400 transition-all"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl
                     text-sm font-semibold focus:outline-none"
        >
          <option value="">All Categories</option>
          <option value="food">🍔 Food</option>
          <option value="grocery">🛒 Grocery</option>
          <option value="pharmacy">💊 Pharmacy</option>
          <option value="courier">📦 Courier</option>
        </select>
        <select
          value={approved}
          onChange={(e) => setApproved(e.target.value)}
          className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl
                     text-sm font-semibold focus:outline-none"
        >
          <option value="">All Status</option>
          <option value="true">Approved</option>
          <option value="false">Pending</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={stores}
        loading={loading}
        emptyMessage="No stores found"
        emptyEmoji="🏪"
      />
    </div>
  );
}