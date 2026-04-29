'use client';

/**
 * Support Tickets List Page
 * Full ticket management for support agents
 */

import { useState, useEffect, useCallback } from 'react';
import { Search } from 'lucide-react';
import { supportAPI } from '../../../lib/api.js';
import TicketCard from '../../../components/support/TicketCard.js';
import { OrderCardSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import Tabs from '../../../components/ui/Tabs.js';
import Badge from '../../../components/ui/Badge.js';

const STATUS_TABS = [
  { id: 'open',        label: '🔴 Open'       },
  { id: 'in_progress', label: '🟡 In Progress' },
  { id: 'resolved',    label: '🟢 Resolved'    },
  { id: 'closed',      label: '⚫ Closed'      }
];

const PRIORITY_COLORS = {
  low:    'default',
  medium: 'warning',
  high:   'danger',
  urgent: 'danger'
};

export default function SupportTicketsPage() {
  const [tickets,   setTickets]   = useState([]);
  const [counts,    setCounts]    = useState({});
  const [loading,   setLoading]   = useState(true);
  const [status,    setStatus]    = useState('open');
  const [priority,  setPriority]  = useState('');
  const [search,    setSearch]    = useState('');
  const [category,  setCategory]  = useState('');

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      const params = { limit: 20 };
      if (status)   params.status   = status;
      if (priority) params.priority = priority;
      if (search)   params.search   = search;
      if (category) params.category = category;

      const result = await supportAPI.getTickets(params);

      if (result.ok && result.data) {
        setTickets(result.data.tickets || []);
        setCounts(result.data.counts   || {});
      }
    } catch (error) {
      console.error('fetchTickets error:', error);
    } finally {
      setLoading(false);
    }
  }, [status, priority, search, category]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const tabsWithCount = STATUS_TABS.map(t => ({
    ...t,
    label: `${t.label} ${counts[t.id] ? `(${counts[t.id]})` : ''}`
  }));

  const CATEGORIES = [
    { id: '',                   label: 'All Categories'      },
    { id: 'order_not_delivered',label: '📦 Not Delivered'    },
    { id: 'payment_issue',      label: '💳 Payment Issue'    },
    { id: 'refund',             label: '💰 Refund'           },
    { id: 'rider_complaint',    label: '🏍️ Rider Complaint'  },
    { id: 'wrong_items',        label: '❌ Wrong Items'      },
    { id: 'app_issue',          label: '📱 App Issue'        },
    { id: 'other',              label: '💬 Other'            }
  ];

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-black text-gray-900">Support Tickets</h1>
        <p className="text-sm text-gray-500">
          {Object.values(counts).reduce((a, b) => a + b, 0)} total tickets
        </p>
      </div>

      {/* ── Status Tabs ── */}
      <Tabs
        tabs={tabsWithCount}
        activeTab={status}
        onChange={setStatus}
        variant="underline"
      />

      {/* ── Filters ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ticket # or subject..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200
                       rounded-xl text-sm focus:outline-none focus:border-indigo-400"
          />
        </div>

        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl
                     text-sm font-semibold focus:outline-none"
        >
          <option value="">All Priorities</option>
          <option value="low">🔵 Low</option>
          <option value="medium">🟡 Medium</option>
          <option value="high">🔴 High</option>
          <option value="urgent">🚨 Urgent</option>
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl
                     text-sm font-semibold focus:outline-none"
        >
          {CATEGORIES.map(c => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
      </div>

      {/* ── Ticket List ── */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <OrderCardSkeleton key={i} />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState
          emoji="🎫"
          title="No Tickets Found"
          message={`No ${status} tickets matching your filters.`}
          actionLabel="Clear Filters"
          onAction={() => { setPriority(''); setSearch(''); setCategory(''); }}
        />
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <TicketCard key={ticket._id} ticket={ticket} />
          ))}
        </div>
      )}
    </div>
  );
}