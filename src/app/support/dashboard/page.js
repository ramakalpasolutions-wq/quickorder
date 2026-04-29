'use client';

/**
 * Support Agent Dashboard
 * Queue overview, priority tickets, agent stats
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { HeadphonesIcon, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth.js';
import { supportAPI } from '../../../lib/api.js';
import TicketCard from '../../../components/support/TicketCard.js';
import StatsCard from '../../../components/admin/StatsCard.js';
import { OrderCardSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import Tabs from '../../../components/ui/Tabs.js';

export default function SupportDashboardPage() {
  const { user } = useAuth();

  const [tickets,   setTickets]   = useState([]);
  const [counts,    setCounts]    = useState({});
  const [loading,   setLoading]   = useState(true);
  const [activeTab, setActiveTab] = useState('unassigned');

  const tabs = [
    { id: 'unassigned', label: '🆕 Unassigned' },
    { id: 'mine',       label: '👤 My Tickets'  },
    { id: 'urgent',     label: '🚨 Urgent'       }
  ];

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        setLoading(true);
        let params = { limit: 10 };

        if (activeTab === 'unassigned') params.assigned = 'unassigned';
        if (activeTab === 'mine')       params.assigned = 'me';
        if (activeTab === 'urgent')     params.priority = 'urgent';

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
    };

    fetchTickets();
  }, [activeTab]);

  // ── Assign ticket to self ─────────────────────────────────────────────────
  const assignToSelf = async (ticketId) => {
    try {
      const result = await supportAPI.updateTicket(ticketId, { action: 'assign_self' });
      if (result.ok) {
        // Move to my tickets
        setTickets(prev => prev.filter(t => t._id !== ticketId));
      }
    } catch (error) {
      console.error('assignToSelf error:', error);
    }
  };

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <HeadphonesIcon size={24} className="text-blue-500" />
          Support Dashboard
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Welcome back, {user?.name?.split(' ')[0]}!
        </p>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatsCard
          title="Open Tickets"
          value={counts.open        || 0}
          icon={<AlertTriangle size={18} />}
          color="red"
          loading={loading}
        />
        <StatsCard
          title="In Progress"
          value={counts.in_progress || 0}
          icon={<Clock size={18} />}
          color="amber"
          loading={loading}
        />
        <StatsCard
          title="Resolved Today"
          value={counts.resolved    || 0}
          icon={<CheckCircle size={18} />}
          color="emerald"
          loading={loading}
        />
        <StatsCard
          title="Total Closed"
          value={counts.closed      || 0}
          icon={<CheckCircle size={18} />}
          color="default"
          loading={loading}
        />
      </div>

      {/* ── Priority Alert ── */}
      {(counts.urgent || 0) > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-red-50 border-2 border-red-200 rounded-2xl
                     flex items-center gap-3"
        >
          <motion.span
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="text-2xl"
          >
            🚨
          </motion.span>
          <div>
            <p className="font-black text-red-800">
              {counts.urgent} Urgent Ticket{counts.urgent > 1 ? 's' : ''} Need Attention!
            </p>
            <p className="text-xs text-red-600">
              Please handle these immediately.
            </p>
          </div>
          <button
            onClick={() => setActiveTab('urgent')}
            className="ml-auto px-3 py-1.5 bg-red-500 text-white
                       text-xs font-black rounded-xl hover:bg-red-600"
          >
            View Urgent →
          </button>
        </motion.div>
      )}

      {/* ── Tabs ── */}
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        variant="pill"
      />

      {/* ── Ticket List ── */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <OrderCardSkeleton key={i} />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState
          emoji={activeTab === 'mine' ? '🎉' : '📭'}
          title={
            activeTab === 'unassigned' ? 'No Unassigned Tickets'  :
            activeTab === 'mine'       ? 'No Tickets Assigned to You' :
                                         'No Urgent Tickets'
          }
          message={
            activeTab === 'unassigned'
              ? 'All tickets are being handled. Great teamwork!'
              : 'Nothing urgent right now. Stay ready!'
          }
        />
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <div key={ticket._id} className="relative group">
              <TicketCard ticket={ticket} />
              {/* Assign to self button for unassigned tickets */}
              {activeTab === 'unassigned' && !ticket.agentId && (
                <motion.button
                  initial={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  className="absolute top-3 right-3 px-3 py-1.5
                             bg-blue-500 text-white text-xs font-black
                             rounded-xl opacity-0 group-hover:opacity-100
                             transition-all duration-200"
                  onClick={(e) => {
                    e.preventDefault();
                    assignToSelf(ticket._id);
                  }}
                >
                  Assign to Me
                </motion.button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}