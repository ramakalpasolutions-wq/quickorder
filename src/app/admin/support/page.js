'use client';

/**
 * Admin Support Overview Page
 */

import { useState, useEffect } from 'react';
import { HeadphonesIcon } from 'lucide-react';
import { supportAPI } from '../../../lib/api.js';
import TicketCard from '../../../components/support/TicketCard.js';
import { OrderCardSkeleton } from '../../../components/ui/Skeleton.js';
import StatsCard from '../../../components/admin/StatsCard.js';
import EmptyState from '../../../components/ui/EmptyState.js';

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState([]);
  const [counts,  setCounts]  = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        const r = await supportAPI.getTickets({ status: 'open', limit: 10 });
        if (r.ok) {
          setTickets(r.data?.tickets || []);
          setCounts(r.data?.counts   || {});
        }
      } finally { setLoading(false); }
    };
    fetch();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <HeadphonesIcon size={24} className="text-blue-500"/>
          Support Overview
        </h1>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatsCard title="Open"        value={counts.open        || 0} color="red"     loading={loading}/>
        <StatsCard title="In Progress" value={counts.in_progress || 0} color="amber"   loading={loading}/>
        <StatsCard title="Resolved"    value={counts.resolved    || 0} color="emerald" loading={loading}/>
        <StatsCard title="Closed"      value={counts.closed      || 0} color="default" loading={loading}/>
      </div>

      <div>
        <h2 className="font-black text-gray-900 mb-4">Open Tickets</h2>
        {loading ? (
          <div className="space-y-3">
            {Array.from({length:3}).map((_,i) => <OrderCardSkeleton key={i}/>)}
          </div>
        ) : tickets.length === 0 ? (
          <EmptyState emoji="🎉" title="No Open Tickets" message="All support tickets are resolved!"/>
        ) : (
          <div className="space-y-3">
            {tickets.map(t => <TicketCard key={t._id} ticket={t}/>)}
          </div>
        )}
      </div>
    </div>
  );
}