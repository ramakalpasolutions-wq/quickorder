'use client';

/**
 * Wallet Page
 * Shows balance, transaction history, and add money option
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth.js';
import { formatPrice, formatDateTime } from '../../../lib/helpers.js';
import Button from '../../../components/ui/Button.js';
import { TextSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import toast from 'react-hot-toast';

// ─── Transaction Row ──────────────────────────────────────────────────────────
function TransactionRow({ tx }) {
  const isCredit = ['credit', 'refund', 'cashback'].includes(tx.type);

  const typeConfig = {
    credit:   { label: 'Money Added',    icon: '💰', color: 'text-emerald-600' },
    debit:    { label: 'Order Payment',  icon: '🛒', color: 'text-red-600'     },
    refund:   { label: 'Refund',         icon: '↩️', color: 'text-blue-600'    },
    cashback: { label: 'Cashback',       icon: '🎁', color: 'text-purple-600'  }
  };

  const config = typeConfig[tx.type] || typeConfig.debit;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-center gap-4 py-4 border-b border-gray-50 last:border-0"
    >
      <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center
                      justify-center text-xl flex-shrink-0">
        {config.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-gray-900 text-sm">{config.label}</p>
        {tx.description && (
          <p className="text-xs text-gray-500 mt-0.5 truncate">{tx.description}</p>
        )}
        <p className="text-xs text-gray-400 mt-0.5">
          {formatDateTime(tx.createdAt)}
        </p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className={`font-black text-base ${config.color}`}>
          {isCredit ? '+' : '-'}{formatPrice(tx.amount)}
        </p>
        <p className="text-xs text-gray-400">
          Bal: {formatPrice(tx.balanceAfter)}
        </p>
      </div>
    </motion.div>
  );
}

export default function WalletPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [addingMoney,  setAddingMoney]  = useState(false);

  // ── Fetch transactions ────────────────────────────────────────────────────
  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const { default: api } = await import('../../../lib/api.js');
      const result = await api.get('/api/wallet/transactions');

      if (result.ok && result.data) {
        setTransactions(result.data.transactions || []);
      }
    } catch {
      // Use empty state
    } finally {
      setLoading(false);
    }
  };

  // ── Add money (demo) ──────────────────────────────────────────────────────
  const handleAddMoney = async () => {
    const amount = prompt('Enter amount to add (₹):');
    if (!amount || isNaN(amount) || Number(amount) <= 0) return;

    try {
      setAddingMoney(true);
      toast.success(`₹${amount} added to wallet (demo mode)`);
      // In production, this would open Razorpay
    } finally {
      setAddingMoney(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-4 space-y-5">

      {/* ── Balance Card ── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-emerald-500 to-teal-600
                   rounded-3xl p-7 text-white shadow-xl shadow-emerald-200"
      >
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-emerald-100 text-sm font-bold uppercase tracking-wider">
              QuickDrop Wallet
            </p>
            <p className="text-5xl font-black mt-1">
              {formatPrice(user?.walletBalance || 0)}
            </p>
            <p className="text-emerald-200 text-xs mt-1">Available Balance</p>
          </div>
          <div className="w-14 h-14 bg-white/20 rounded-2xl
                          flex items-center justify-center">
            <Wallet size={28} className="text-white" />
          </div>
        </div>

        {/* Quick actions */}
        <div className="flex gap-3">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleAddMoney}
            disabled={addingMoney}
            className="flex-1 flex items-center justify-center gap-2
                       bg-white text-emerald-700 font-black text-sm
                       py-3 rounded-xl shadow-md hover:shadow-lg
                       transition-all disabled:opacity-60"
          >
            <Plus size={18} />
            Add Money
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="flex-1 flex items-center justify-center gap-2
                       bg-white/20 text-white font-bold text-sm
                       py-3 rounded-xl border border-white/30
                       transition-all"
          >
            <ArrowUpRight size={18} />
            Withdraw
          </motion.button>
        </div>
      </motion.div>

      {/* ── Benefits ── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { emoji: '⚡', label: 'Instant', desc: 'Payments' },
          { emoji: '🔒', label: 'Secure',  desc: 'Encrypted'  },
          { emoji: '💰', label: 'Cashback',desc: 'On orders' }
        ].map((item) => (
          <div key={item.label}
               className="bg-white rounded-2xl border border-gray-100
                          p-3 text-center shadow-sm">
            <p className="text-2xl mb-1">{item.emoji}</p>
            <p className="text-xs font-black text-gray-900">{item.label}</p>
            <p className="text-xs text-gray-400">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* ── Transactions ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-black text-gray-900">Transaction History</h2>
        </div>

        <div className="px-5">
          {loading ? (
            <div className="py-4 space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <TextSkeleton key={i} lines={2} />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <EmptyState
              emoji="💳"
              title="No Transactions Yet"
              message="Your wallet transaction history will appear here."
              className="py-10"
            />
          ) : (
            <div>
              {transactions.map((tx) => (
                <TransactionRow key={tx._id} tx={tx} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}