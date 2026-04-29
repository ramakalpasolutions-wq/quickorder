'use client';

/**
 * Support Action Panel Component
 * Quick actions for support agents on a ticket
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, Tag, ArrowUp, XCircle, CheckCircle } from 'lucide-react';
import Button from '../ui/Button.js';
import Input from '../ui/Input.js';
import toast from 'react-hot-toast';
import { supportAPI } from '../../lib/api.js';

export default function ActionPanel({ ticket, onAction }) {
  const [refundAmount, setRefundAmount] = useState('');
  const [promoCode,    setPromoCode]    = useState('');
  const [loading,      setLoading]      = useState(null);

  const handleAction = async (action, data = {}) => {
    try {
      setLoading(action);
      const result = await supportAPI.updateTicket(ticket._id, { action, ...data });

      if (result.ok) {
        toast.success(`Action completed: ${action}`);
        onAction?.(action, result.data);
      } else {
        toast.error(result.message || 'Action failed');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setLoading(null);
    }
  };

  const isOpen = ['open', 'in_progress'].includes(ticket?.status);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4 shadow-sm">
      <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
        Quick Actions
      </h3>

      {/* Refund */}
      {isOpen && (
        <div className="space-y-2">
          <Input
            label="Issue Refund (₹)"
            type="number"
            value={refundAmount}
            onChange={(e) => setRefundAmount(e.target.value)}
            placeholder="Amount"
            prefix="₹"
            size="sm"
          />
          <Button
            onClick={() => handleAction('refund', { amount: Number(refundAmount) })}
            loading={loading === 'refund'}
            disabled={!refundAmount || isNaN(refundAmount)}
            variant="danger"
            size="sm"
            fullWidth
            icon={<DollarSign size={14} />}
          >
            Issue Refund
          </Button>
        </div>
      )}

      {/* Promo code */}
      {isOpen && (
        <div className="space-y-2">
          <Input
            label="Send Promo Code"
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
            placeholder="e.g. SORRY50"
            size="sm"
          />
          <Button
            onClick={() => handleAction('send_promo', { code: promoCode })}
            loading={loading === 'send_promo'}
            disabled={!promoCode.trim()}
            variant="secondary"
            size="sm"
            fullWidth
            icon={<Tag size={14} />}
          >
            Send Promo
          </Button>
        </div>
      )}

      {/* Escalate */}
      {isOpen && (
        <Button
          onClick={() => handleAction('escalate')}
          loading={loading === 'escalate'}
          variant="warning"
          size="sm"
          fullWidth
          icon={<ArrowUp size={14} />}
        >
          Escalate Ticket
        </Button>
      )}

      {/* Close / Resolve */}
      {isOpen && (
        <div className="flex gap-2">
          <Button
            onClick={() => handleAction('resolve')}
            loading={loading === 'resolve'}
            variant="success"
            size="sm"
            fullWidth
            icon={<CheckCircle size={14} />}
          >
            Resolve
          </Button>
          <Button
            onClick={() => handleAction('close')}
            loading={loading === 'close'}
            variant="ghost"
            size="sm"
            fullWidth
            icon={<XCircle size={14} />}
          >
            Close
          </Button>
        </div>
      )}

      {!isOpen && (
        <div className="text-center py-3 text-sm text-gray-500 font-medium">
          Ticket is {ticket?.status}. No actions available.
        </div>
      )}
    </div>
  );
}