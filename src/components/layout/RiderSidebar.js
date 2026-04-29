'use client';

/**
 * Rider Sidebar
 * Navigation for the rider app
 * Shows online status and earnings summary
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Home, Navigation, DollarSign, Clock, User, LogOut, Bike } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import Switch from '../ui/Switch.js';
import { useState } from 'react';

const NAV_ITEMS = [
  { href: '/rider/home',         icon: <Home size={20} />,       label: 'Home',           desc: 'Dashboard'        },
  { href: '/rider/active-order', icon: <Navigation size={20} />, label: 'Active Delivery',desc: 'Current order'    },
  { href: '/rider/earnings',     icon: <DollarSign size={20} />, label: 'Earnings',       desc: 'Income & payouts' },
  { href: '/rider/history',      icon: <Clock size={20} />,      label: 'History',        desc: 'Past deliveries'  },
  { href: '/rider/profile',      icon: <User size={20} />,       label: 'Profile',        desc: 'Your account'     }
];

export default function RiderSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isOnline, setIsOnline] = useState(true);

  return (
    <aside className="fixed left-0 top-0 h-full w-60 z-30 flex flex-col
                      bg-gray-900 text-white shadow-2xl">
      {/* ── Logo ── */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
        <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500
                        rounded-xl flex items-center justify-center shadow-md">
          <Bike size={20} className="text-white" />
        </div>
        <div>
          <p className="font-black text-white text-sm">Rider App</p>
          <p className="text-xs text-gray-400 truncate max-w-[110px]">
            {user?.name || 'Rider'}
          </p>
        </div>
      </div>

      {/* ── Online Toggle ── */}
      <div className="mx-3 my-3 p-3 rounded-2xl bg-white/5 border border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold">
              {isOnline ? '🟢 Online' : '⚫ Offline'}
            </p>
            <p className="text-xs text-gray-400">
              {isOnline ? 'Ready for orders' : 'Not accepting'}
            </p>
          </div>
          <Switch
            checked={isOnline}
            onChange={setIsOnline}
            color="emerald"
            size="sm"
          />
        </div>
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;

          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.97 }}
                className={`
                  flex items-center gap-3 px-3 py-3 rounded-xl
                  transition-all duration-200 cursor-pointer
                  ${isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                    : 'text-gray-400 hover:bg-white/10 hover:text-white'
                  }
                `}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                <div>
                  <p className="text-sm font-bold leading-tight">{item.label}</p>
                  <p className={`text-xs ${isActive ? 'text-emerald-200' : 'text-gray-500'}`}>
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* ── Logout ── */}
      <div className="p-3 border-t border-white/10">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
                     text-gray-400 hover:bg-red-500/20 hover:text-red-400
                     transition-all duration-200"
        >
          <LogOut size={18} />
          <span className="text-sm font-semibold">Logout</span>
        </button>
      </div>
    </aside>
  );
}