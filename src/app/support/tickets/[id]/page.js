'use client';

/**
 * Support Ticket Detail Page
 * Split panel: ticket info + chat + action panel
 */

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Package, Clock } from 'lucide-react';
import { supportAPI } from '../../../../lib/api.js';
import ChatBox from '../../../../components/support/ChatBox.js';
import ActionPanel from '../../../../components/support/ActionPanel.js';
import { StatusBadge } from '../../../../components/ui/Badge.js';
import { PageLoader } from '../../../../components/ui/Loader.js';
import { formatPrice, formatDateTime, timeAgo } from '../../../../lib/helpers.js';
import toast from 'react-hot-toast';

const PRIORITY_CONFIG = {
  low:    { bg: 'bg-blue-50',   text: 'text-blue-700',   label: '🔵 Low'    },
  medium: { bg: 'bg-amber-50',  text: 'text-amber-700',  label: '🟡 Medium' },
  high:   { bg: 'bg-red-50',    text: 'text-red-700',    label: '🔴 High'   },
  urgent: { bg: 'bg-red-100',   text: 'text-red-800',    label: '🚨 Urgent' }
};

const CATEGORY_LABELS = {
  order_not_delivered: '📦 Order Not Delivered',
  wrong_items:         '❌ Wrong Items',
  payment_issue:       '💳 Payment Issue',
  refund:              '💰 Refund Request',
  rider_complaint:     '🏍️ Rider Complaint',
  store_complaint:     '🏪 Store Complaint',
  app_issue:           '📱 App Issue',
  other:               '💬 Other'
};

export default function TicketDetailPage() {
  const { id }  = useParams();
  const router  = useRouter();

  const [ticket,  setTicket]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error,   setError]   = useState(null);

  // ── Fetch ticket ──────────────────────────────────────────────────────────
  const fetchTicket = useCallback(async () => {
    try {
      const result = await supportAPI.getTicket(id);
      if (result.ok && result.data) {
        setTicket(result.data);
      } else {
        setError('Ticket not found');
      }
    } catch {
      setError('Failed to load ticket');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchTicket(); }, [fetchTicket]);

  // ── Send message ──────────────────────────────────────────────────────────
  const handleSendMessage = async (message) => {
    try {
      setSending(true);
      const result = await supportAPI.sendMessage(id, message);

      if (result.ok && result.data) {
        // Add message to ticket
        setTicket(prev => ({
          ...prev,
          messages: [...(prev?.messages || []), result.data.message]
        }));
      }
    } catch {
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  // ── Handle action ─────────────────────────────────────────────────────────
  const handleAction = (action, data) => {
    // Refresh ticket after action
    fetchTicket();
    toast.success(`Action '${action}' completed`);
  };

  if (loading) return <PageLoader text="Loading ticket..." />;

  if (error || !ticket) {
    return (
      <div className="text-center py-20">
        <p className="text-5xl mb-4">🎫</p>
        <h2 className="text-xl font-black text-gray-900 mb-2">Ticket Not Found</h2>
        <button
          onClick={() => router.back()}
          className="px-6 py-3 bg-blue-600 text-white font-bold rounded-2xl"
        >
          Go Back
        </button>
      </div>
    );
  }

  const priorityConfig = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.medium;

  return (
    <div className="space-y-4">

      {/* ── Header ── */}
      <div className="flex items-center gap-3">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => router.back()}
          className="w-10 h-10 bg-white rounded-xl border border-gray-200
                     flex items-center justify-center shadow-sm"
        >
          <ArrowLeft size={18} className="text-gray-700" />
        </motion.button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-black text-gray-500">
              #{ticket.ticketNumber}
            </span>
            <StatusBadge status={ticket.status} />
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full
                              ${priorityConfig.bg} ${priorityConfig.text}`}>
              {priorityConfig.label}
            </span>
          </div>
          <h1 className="text-lg font-black text-gray-900 mt-0.5 truncate">
            {ticket.subject}
          </h1>
        </div>
      </div>

      {/* ── Main content: 2-column on desktop ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── Left: Chat + Info ── */}
        <div className="lg:col-span-2 space-y-4">

          {/* Ticket info card */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">

              {/* Customer info */}
              <div className="flex items-start gap-2">
                <User size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase">Customer</p>
                  <p className="text-sm font-bold text-gray-900">{ticket.userId?.name}</p>
                  <p className="text-xs text-gray-500">+91 {ticket.userId?.phone}</p>
                </div>
              </div>

              {/* Category */}
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase mb-1">Category</p>
                <p className="text-sm font-semibold text-gray-800">
                  {CATEGORY_LABELS[ticket.category] || ticket.category}
                </p>
              </div>

              {/* Created time */}
              <div className="flex items-start gap-2">
                <Clock size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase">Created</p>
                  <p className="text-sm font-semibold">{timeAgo(ticket.createdAt)}</p>
                  <p className="text-xs text-gray-400">{formatDateTime(ticket.createdAt)}</p>
                </div>
              </div>

            </div>

            {/* Related order */}
            {ticket.orderId && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <Package size={16} className="text-indigo-500 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs font-bold text-gray-500 uppercase">Related Order</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="font-black text-gray-900 text-sm">
                        #{ticket.orderId.orderNumber}
                      </span>
                      <StatusBadge status={ticket.orderId.status} />
                      <span className="font-bold text-indigo-600 text-sm">
                        {formatPrice(ticket.orderId.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Agent assigned */}
            {ticket.agentId && (
              <div className="mt-3 flex items-center gap-2 text-sm">
                <span className="text-gray-400">Assigned to:</span>
                <span className="font-bold text-blue-700">{ticket.agentId.name}</span>
              </div>
            )}

            {/* Refund issued */}
            {ticket.isRefundIssued && (
              <div className="mt-3 flex items-center gap-2 p-2.5 bg-emerald-50
                              border border-emerald-200 rounded-xl">
                <span>💰</span>
                <p className="text-sm font-bold text-emerald-800">
                  Refund of {formatPrice(ticket.refundAmount)} issued
                </p>
              </div>
            )}
          </div>

          {/* Chat box */}
          <div style={{ height: '400px' }} className="bg-white rounded-2xl
                                                       border border-gray-100 shadow-sm overflow-hidden">
            <ChatBox
              messages={ticket.messages || []}
              onSend={handleSendMessage}
              loading={sending}
            />
          </div>
        </div>

        {/* ── Right: Action Panel ── */}
        <div className="space-y-4">
          <ActionPanel
            ticket={ticket}
            onAction={handleAction}
          />

          {/* Ticket timeline */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <h3 className="font-black text-gray-900 text-sm mb-4">Ticket Timeline</h3>
            <div className="space-y-3">
              {[
                { label: 'Created',   time: ticket.createdAt,   emoji: '🆕' },
                ticket.resolvedAt && { label: 'Resolved', time: ticket.resolvedAt, emoji: '✅' }
              ].filter(Boolean).map((event, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="text-base flex-shrink-0">{event.emoji}</span>
                  <div>
                    <p className="text-xs font-bold text-gray-700">{event.label}</p>
                    <p className="text-xs text-gray-400">{formatDateTime(event.time)}</p>
                  </div>
                </div>
              ))}

              {/* Message count */}
              <div className="flex items-start gap-3">
                <span className="text-base flex-shrink-0">💬</span>
                <div>
                  <p className="text-xs font-bold text-gray-700">Messages</p>
                  <p className="text-xs text-gray-400">
                    {ticket.messages?.length || 0} messages exchanged
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}