'use client';

/**
 * Admin Users Page
 * Manage all platform users with search, filter, role management
 */

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, Shield, Ban, CheckCircle } from 'lucide-react';
import { adminAPI } from '../../../lib/api.js';
import DataTable from '../../../components/admin/DataTable.js';
import StatsCard from '../../../components/admin/StatsCard.js';
import Badge from '../../../components/ui/Badge.js';
import Avatar from '../../../components/ui/Avatar.js';
import { ConfirmModal } from '../../../components/ui/Modal.js';
import { formatDateTime, timeAgo } from '../../../lib/helpers.js';
import toast from 'react-hot-toast';

const ROLE_COLORS = {
  customer:         'default',
  store_owner:      'warning',
  rider:            'success',
  super_admin:      'danger',
  national_head:    'purple',
  regional_manager: 'info',
  support_agent:    'primary'
};

export default function AdminUsersPage() {
  const [users,      setUsers]      = useState([]);
  const [roleCounts, setRoleCounts] = useState({});
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page,       setPage]       = useState(1);
  const [total,      setTotal]      = useState(0);
  const [confirmAction, setConfirmAction] = useState(null);

  const ROLES = [
    { id: '', label: 'All Roles' },
    { id: 'customer', label: 'Customer' },
    { id: 'store_owner', label: 'Store Owner' },
    { id: 'rider', label: 'Rider' },
    { id: 'support_agent', label: 'Support' },
    { id: 'super_admin', label: 'Admin' }
  ];

  // ── Fetch users ───────────────────────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 20 };
      if (search)     params.search   = search;
      if (roleFilter) params.role     = roleFilter;

      const result = await adminAPI.getUsers(params);
      if (result.ok && result.data) {
        setUsers(result.data.users || []);
        setRoleCounts(result.data.roleCounts || {});
        setTotal(result.data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('fetchUsers error:', error);
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // ── Handle user action ────────────────────────────────────────────────────
  const handleAction = async (action, userId) => {
    try {
      const result = await adminAPI.updateUser(userId, { action });
      if (result.ok) {
        toast.success(`User ${action} successful`);
        fetchUsers();
      } else {
        toast.error(result.message || 'Action failed');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setConfirmAction(null);
    }
  };

  // ── Table columns ─────────────────────────────────────────────────────────
  const columns = [
    {
      key:   '_id',
      label: 'User',
      render:(val, row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.name || 'U'} size="sm" />
          <div>
            <p className="text-sm font-bold text-gray-900">{row.name}</p>
            <p className="text-xs text-gray-500">+91 {row.phone}</p>
          </div>
        </div>
      )
    },
    {
      key:   'role',
      label: 'Role',
      render:(val) => (
        <Badge variant={ROLE_COLORS[val] || 'default'} size="xs">
          {val?.replace('_',' ')}
        </Badge>
      ),
      sortable: true
    },
    {
      key:   'isActive',
      label: 'Status',
      render:(val) => (
        <span className={`text-xs font-bold px-2 py-1 rounded-full ${
          val ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
        }`}>
          {val ? '✅ Active' : '❌ Blocked'}
        </span>
      )
    },
    {
      key:   'walletBalance',
      label: 'Wallet',
      render:(val) => (
        <span className="text-sm font-bold text-gray-700">₹{val || 0}</span>
      ),
      sortable: true
    },
    {
      key:   'lastLoginAt',
      label: 'Last Active',
      render:(val) => (
        <span className="text-xs text-gray-400">{val ? timeAgo(val) : 'Never'}</span>
      )
    },
    {
      key:   'createdAt',
      label: 'Joined',
      render:(val) => (
        <span className="text-xs text-gray-400">{timeAgo(val)}</span>
      ),
      sortable: true
    },
    {
      key:   '_id',
      label: 'Actions',
      render:(val, row) => (
        <div className="flex items-center gap-2">
          {row.isActive ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setConfirmAction({ action: 'block', userId: val, name: row.name });
              }}
              className="text-xs font-bold text-red-600 hover:text-red-800
                         px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
            >
              Block
            </button>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleAction('unblock', val);
              }}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-800
                         px-2 py-1 rounded-lg hover:bg-emerald-50 transition-colors"
            >
              Unblock
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-black text-gray-900">Users</h1>
        <p className="text-sm text-gray-500">{total.toLocaleString()} total users</p>
      </div>

      {/* ── Role stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatsCard
          title="Customers"
          value={roleCounts.customer || 0}
          icon={<Users size={18} />}
          color="indigo"
          loading={loading}
        />
        <StatsCard
          title="Store Owners"
          value={roleCounts.store_owner || 0}
          icon={<Shield size={18} />}
          color="amber"
          loading={loading}
        />
        <StatsCard
          title="Riders"
          value={roleCounts.rider || 0}
          icon={<CheckCircle size={18} />}
          color="emerald"
          loading={loading}
        />
        <StatsCard
          title="Support Staff"
          value={roleCounts.support_agent || 0}
          icon={<Ban size={18} />}
          color="purple"
          loading={loading}
        />
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone or email..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200
                       rounded-xl text-sm focus:outline-none focus:border-indigo-400
                       transition-all"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl
                     text-sm font-semibold focus:outline-none focus:border-indigo-400"
        >
          {ROLES.map(r => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>
      </div>

      {/* ── Users Table ── */}
      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        emptyMessage="No users found"
        emptyEmoji="👤"
      />

      {/* ── Confirm block modal ── */}
      <ConfirmModal
        isOpen={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => confirmAction && handleAction(confirmAction.action, confirmAction.userId)}
        title={`Block ${confirmAction?.name}?`}
        message="This user will not be able to login. You can unblock them later."
        confirmText="Block User"
        variant="danger"
      />
    </div>
  );
}