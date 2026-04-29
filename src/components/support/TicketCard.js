'use client';

/**
 * Support Ticket Card Component
 * Shows ticket summary in the support panel list
 */

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ChevronRight, Clock } from 'lucide-react';
import { timeAgo } from '../../lib/helpers.js';
import Badge from '../ui/Badge.js';

const PRIORITY_CONFIG = {
  low:    { variant: 'info',    label: 'Low'    },
  medium: { variant: 'warning', label: 'Medium' },
  high:   { variant: 'danger',  label: 'High'   },
  urgent: { variant: 'danger',  label: '🚨 Urgent' }
};

const STATUS_CONFIG = {
  open:        { variant: 'warning', label: 'Open'       },
  in_progress: { variant: 'primary', label: 'In Progress'},
  resolved:    { variant: 'success', label: 'Resolved'   },
  closed:      { variant: 'default', label: 'Closed'     }
};

const CATEGORY_EMOJIS = {
  order_not_delivered: '📦',
  wrong_items:         '❌',
  payment_issue:       '💳',
  refund:              '💰',
  rider_complaint:     '🏍️',
  store_complaint:     '🏪',
  app_issue:           '📱',
  other:               '💬'
};

export default function TicketCard({ ticket }) {
  const priority = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.medium;
  const status   = STATUS_CONFIG[ticket.status]     || STATUS_CONFIG.open;

  return (
    <Link href={`/tickets/${ticket._id}`}>
      <motion.div
        whileHover={{ x: 2, boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}
        whileTap={{ scale: 0.99 }}
        className="bg-white rounded-2xl border border-gray-100 p-4
                   flex items-start gap-4 cursor-pointer
                   hover:border-indigo-200 transition-all duration-200"
      >
        {/* Category emoji */}
        <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center
                        justify-center text-xl flex-shrink-0">
          {CATEGORY_EMOJIS[ticket.category] || '💬'}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-black text-gray-500">
              #{ticket.ticketNumber}
            </span>
            <Badge variant={priority.variant} size="xs">
              {priority.label}
            </Badge>
            <Badge variant={status.variant} size="xs">
              {status.label}
            </Badge>
          </div>

          <p className="text-sm font-black text-gray-900 truncate mb-1">
            {ticket.subject}
          </p>

          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Clock size={10} />
              {timeAgo(ticket.createdAt)}
            </span>
            {ticket.userId?.name && (
              <span className="truncate">by {ticket.userId.name}</span>
            )}
            {ticket.messages?.length > 0 && (
              <span>{ticket.messages.length} message{ticket.messages.length !== 1 ? 's' : ''}</span>
            )}
          </div>
        </div>

        <ChevronRight size={16} className="text-gray-400 flex-shrink-0 mt-1" />
      </motion.div>
    </Link>
  );
}