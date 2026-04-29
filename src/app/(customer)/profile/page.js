'use client';

/**
 * Customer Profile Page
 * Shows user info, addresses, wallet, and settings
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, MapPin, Wallet, Tag, Gift, LogOut,
  Edit, ChevronRight, Plus, Copy, Check
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth.js';
import AddressCard from '../../../components/customer/AddressCard.js';
import Avatar from '../../../components/ui/Avatar.js';
import Button from '../../../components/ui/Button.js';
import { formatPrice, timeAgo } from '../../../lib/helpers.js';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const router  = useRouter();
  const [copied, setCopied] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName]         = useState(user?.name || '');

  // ── Copy referral code ────────────────────────────────────────────────────
  const copyReferral = async () => {
    if (!user?.referralCode) return;
    await navigator.clipboard.writeText(user.referralCode);
    setCopied(true);
    toast.success('Referral code copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  // ── Profile sections ──────────────────────────────────────────────────────
  const menuItems = [
    {
      icon:  <MapPin size={18} />,
      label: 'Saved Addresses',
      badge: user?.addresses?.length || 0,
      href:  null,
      action:() => document.getElementById('addresses')?.scrollIntoView({ behavior: 'smooth' })
    },
    {
      icon:  <Wallet size={18} />,
      label: 'Wallet',
      badge: formatPrice(user?.walletBalance || 0),
      href:  '/wallet'
    },
    {
      icon:  <Tag size={18} />,
      label: 'Offers & Coupons',
      href:  '/offers'
    },
    {
      icon:  <Gift size={18} />,
      label: 'Refer & Earn',
      badge: '₹50',
      href:  null,
      action:() => document.getElementById('referral')?.scrollIntoView({ behavior: 'smooth' })
    }
  ];

  return (
    <div className="max-w-lg mx-auto px-4 py-4 space-y-5 pb-24">

      {/* ── Profile Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-indigo-600 to-purple-600
                   rounded-3xl p-6 text-white"
      >
        <div className="flex items-start gap-4">
          <Avatar
            name={user?.name || 'User'}
            src={user?.avatarUrl}
            size="lg"
            border
          />
          <div className="flex-1 min-w-0">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="bg-white/20 text-white placeholder-white/60
                             border border-white/30 rounded-xl px-3 py-1
                             text-sm font-bold focus:outline-none flex-1"
                  autoFocus
                />
                <button
                  onClick={() => {
                    updateUser({ name: newName });
                    setEditingName(false);
                    toast.success('Name updated!');
                  }}
                  className="text-xs font-black bg-white text-indigo-600
                             px-2 py-1 rounded-lg"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="font-black text-white text-xl leading-tight">
                  {user?.name || 'User'}
                </h2>
                <button onClick={() => setEditingName(true)}>
                  <Edit size={14} className="text-white/70" />
                </button>
              </div>
            )}
            <p className="text-indigo-200 text-sm mt-0.5">+91 {user?.phone}</p>
            <p className="text-indigo-200 text-xs mt-1">
              Member since {user?.createdAt ? timeAgo(user.createdAt) : 'recently'}
            </p>
          </div>
        </div>

        {/* Wallet balance quick view */}
        <div className="mt-5 bg-white/10 rounded-2xl p-3 flex justify-between">
          <div className="text-center">
            <p className="text-white font-black text-lg">
              {formatPrice(user?.walletBalance || 0)}
            </p>
            <p className="text-indigo-200 text-xs">Wallet Balance</p>
          </div>
          <div className="w-px bg-white/20" />
          <div className="text-center">
            <p className="text-white font-black text-lg">
              {user?.addresses?.length || 0}
            </p>
            <p className="text-indigo-200 text-xs">Saved Addresses</p>
          </div>
          <div className="w-px bg-white/20" />
          <div className="text-center">
            <p className="text-white font-black text-lg capitalize">
              {user?.role?.replace('_', ' ') || 'Customer'}
            </p>
            <p className="text-indigo-200 text-xs">Account Type</p>
          </div>
        </div>
      </motion.div>

      {/* ── Menu Items ── */}
      <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100 shadow-sm overflow-hidden">
        {menuItems.map((item, i) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            {item.href ? (
              <Link href={item.href}>
                <div className="flex items-center justify-between px-5 py-4
                                hover:bg-gray-50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-gray-100 rounded-xl
                                    flex items-center justify-center text-gray-600">
                      {item.icon}
                    </div>
                    <span className="font-semibold text-gray-900">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.badge && (
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50
                                       px-2 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight size={16} className="text-gray-400" />
                  </div>
                </div>
              </Link>
            ) : (
              <button
                onClick={item.action}
                className="w-full flex items-center justify-between px-5 py-4
                           hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-gray-100 rounded-xl
                                  flex items-center justify-center text-gray-600">
                    {item.icon}
                  </div>
                  <span className="font-semibold text-gray-900">{item.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  {item.badge && (
                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50
                                     px-2 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight size={16} className="text-gray-400" />
                </div>
              </button>
            )}
          </motion.div>
        ))}
      </div>

      {/* ── Saved Addresses ── */}
      <div id="addresses" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-black text-gray-900">Saved Addresses</h2>
          <Link href="/profile/addresses">
            <span className="text-xs font-bold text-indigo-600 flex items-center gap-1">
              <Plus size={12} /> Add New
            </span>
          </Link>
        </div>

        {user?.addresses?.length > 0 ? (
          user.addresses.map((addr) => (
            <AddressCard
              key={addr._id}
              address={addr}
              showActions={false}
            />
          ))
        ) : (
          <div className="p-6 bg-gray-50 rounded-2xl text-center
                          border-2 border-dashed border-gray-200">
            <MapPin size={32} className="mx-auto text-gray-300 mb-2" />
            <p className="text-sm text-gray-500 font-medium">No saved addresses</p>
            <p className="text-xs text-gray-400 mt-1">
              Add an address to checkout faster
            </p>
          </div>
        )}
      </div>

      {/* ── Referral Section ── */}
      {user?.referralCode && (
        <div id="referral"
             className="bg-gradient-to-r from-amber-50 to-orange-50
                        border border-amber-200 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Gift size={20} className="text-amber-600" />
            <h3 className="font-black text-amber-900">Refer & Earn ₹50</h3>
          </div>
          <p className="text-sm text-amber-800 mb-4">
            Share your code with friends. You both get ₹50 when they place their first order!
          </p>

          <div className="flex items-center gap-3">
            <div className="flex-1 bg-white border-2 border-amber-200 rounded-xl
                            px-4 py-3 flex items-center justify-between">
              <span className="font-black text-amber-700 tracking-widest text-lg">
                {user.referralCode}
              </span>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={copyReferral}
              className="px-4 py-3 bg-amber-500 text-white font-black
                         rounded-xl flex items-center gap-2 shadow-md
                         shadow-amber-200 transition-all"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Copied!' : 'Copy'}
            </motion.button>
          </div>
        </div>
      )}

      {/* ── Logout ── */}
      <Button
        variant="danger"
        fullWidth
        onClick={logout}
        icon={<LogOut size={18} />}
      >
        Logout
      </Button>
    </div>
  );
}