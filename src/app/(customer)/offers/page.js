'use client';

/**
 * Offers & Coupons Page
 * Shows available promo codes with copy and apply functionality
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Tag, Search } from 'lucide-react';
import PromoCard from '../../../components/customer/PromoCard.js';
import { TextSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import Input from '../../../components/ui/Input.js';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export default function OffersPage() {
  const router = useRouter();
  const [promos,   setPromos]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [filter,   setFilter]   = useState('all');

  // ── Fetch promo codes ─────────────────────────────────────────────────────
  useEffect(() => {
    fetchPromos();
  }, []);

  const fetchPromos = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/cart', {
        method:  'GET',
        credentials: 'include'
      });

      // Use mock data since promos endpoint varies
      const mockPromos = [
        {
          _id:           'promo_001',
          code:          'FIRST50',
          type:          'percentage',
          value:         50,
          minOrderAmount:99,
          maxDiscount:   100,
          expiresAt:     new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          isActive:      true,
          applicableFor: ['all']
        },
        {
          _id:           'promo_002',
          code:          'FREEDEL',
          type:          'free_delivery',
          value:         100,
          minOrderAmount:199,
          maxDiscount:   50,
          expiresAt:     new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
          isActive:      true,
          applicableFor: ['food', 'grocery']
        },
        {
          _id:           'promo_003',
          code:          'SAVE30',
          type:          'flat',
          value:         30,
          minOrderAmount:149,
          maxDiscount:   30,
          expiresAt:     new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          isActive:      true,
          applicableFor: ['all']
        },
        {
          _id:           'promo_004',
          code:          'CASHBACK10',
          type:          'cashback',
          value:         10,
          minOrderAmount:249,
          maxDiscount:   50,
          expiresAt:     new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
          isActive:      true,
          applicableFor: ['pharmacy']
        }
      ];

      setPromos(mockPromos);
    } catch {
      setPromos([]);
    } finally {
      setLoading(false);
    }
  };

  // ── Filter promos ─────────────────────────────────────────────────────────
  const filteredPromos = promos.filter(p => {
    const matchSearch = !search || p.code.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || p.type === filter ||
                        p.applicableFor?.includes(filter);
    return matchSearch && matchFilter;
  });

  const filterTabs = [
    { id: 'all',          label: '🏠 All'        },
    { id: 'percentage',   label: '% Off'          },
    { id: 'flat',         label: '₹ Flat Off'    },
    { id: 'free_delivery',label: '🚴 Free Delivery'},
    { id: 'cashback',     label: '💰 Cashback'    }
  ];

  const handleApply = (code) => {
    router.push('/cart');
    toast.success(`Navigate to cart and apply code: ${code}`);
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-4 space-y-5">

      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <Tag size={24} className="text-indigo-500" />
          Offers & Coupons
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Save more on every order
        </p>
      </div>

      {/* ── Search ── */}
      <Input
        placeholder="Search promo codes..."
        value={search}
        onChange={(e) => setSearch(e.target.value.toUpperCase())}
        icon={<Search size={16} />}
      />

      {/* ── Filter tabs ── */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
        {filterTabs.map((tab) => (
          <motion.button
            key={tab.id}
            whileTap={{ scale: 0.95 }}
            onClick={() => setFilter(tab.id)}
            className={`
              flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold
              transition-all duration-200
              ${filter === tab.id
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200'
              }
            `}
          >
            {tab.label}
          </motion.button>
        ))}
      </div>

      {/* ── Promo Cards ── */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 shadow-sm">
              <TextSkeleton lines={4} />
            </div>
          ))}
        </div>
      ) : filteredPromos.length === 0 ? (
        <EmptyState
          emoji="🎟️"
          title="No Offers Found"
          message={search ? `No promo codes matching "${search}"` : 'No offers available right now. Check back soon!'}
          actionLabel={search ? 'Clear Search' : undefined}
          onAction={() => setSearch('')}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-4"
        >
          {filteredPromos.map((promo, i) => (
            <motion.div
              key={promo._id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <PromoCard promo={promo} onApply={handleApply} />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* ── Info note ── */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl">
        <p className="text-xs font-bold text-blue-800">
          ℹ️ How to use promo codes
        </p>
        <p className="text-xs text-blue-600 mt-1">
          Copy a code above and apply it at checkout. Discounts are applied automatically before payment.
        </p>
      </div>
    </div>
  );
}