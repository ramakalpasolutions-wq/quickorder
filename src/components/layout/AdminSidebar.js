'use client';

/**
 * Admin Sidebar
 * Navigation for the admin panel
 * Collapsible with icons and labels
 */

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, Store, Bike, ShoppingBag,
  MapPin, CreditCard, HeadphonesIcon, BarChart3,
  Settings, ChevronLeft, ChevronRight, LogOut, Zap
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import Avatar from '../ui/Avatar.js';

// ─── Nav Items ────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { href: '/admin/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
  { href: '/admin/users',     icon: <Users size={20} />,           label: 'Users'     },
  { href: '/admin/stores',    icon: <Store size={20} />,           label: 'Stores'    },
  { href: '/admin/riders',    icon: <Bike size={20} />,            label: 'Riders'    },
  { href: '/admin/orders',    icon: <ShoppingBag size={20} />,     label: 'Orders'    },
  { href: '/admin/regions',   icon: <MapPin size={20} />,          label: 'Regions'   },
  { href: '/admin/payments',  icon: <CreditCard size={20} />,      label: 'Payments'  },
  { href: '/admin/support',   icon: <HeadphonesIcon size={20} />,  label: 'Support'   },
  { href: '/admin/analytics', icon: <BarChart3 size={20} />,       label: 'Analytics' },
  { href: '/admin/settings',  icon: <Settings size={20} />,        label: 'Settings'  }
];

export default function AdminSidebar() {
  const pathname   = usePathname();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed left-0 top-0 h-full z-30 flex flex-col
                 bg-gray-900 text-white overflow-hidden shadow-2xl"
    >
      {/* ── Logo ── */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600
                        rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
          <Zap size={20} className="text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="font-black text-lg whitespace-nowrap"
            >
              Quick<span className="text-indigo-400">Drop</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.97 }}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-xl
                  transition-all duration-200 cursor-pointer
                  ${isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50'
                    : 'text-gray-400 hover:bg-white/10 hover:text-white'
                  }
                `}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -5 }}
                      className="text-sm font-semibold whitespace-nowrap"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {/* Active indicator dot */}
                {isActive && collapsed && (
                  <span className="absolute right-2 w-1.5 h-1.5 bg-indigo-400 rounded-full" />
                )}
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* ── User + Collapse ── */}
      <div className="border-t border-white/10 p-3 space-y-2">
        {/* User info */}
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar name={user?.name || 'Admin'} size="sm" />
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 min-w-0"
              >
                <p className="text-xs font-bold text-white truncate">
                  {user?.name || 'Admin'}
                </p>
                <p className="text-xs text-gray-500 truncate capitalize">
                  {user?.role?.replace('_', ' ')}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Logout button */}
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl
                     text-gray-400 hover:bg-red-500/20 hover:text-red-400
                     transition-all duration-200"
        >
          <LogOut size={18} className="flex-shrink-0" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm font-semibold"
              >
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center py-2 rounded-xl
                     text-gray-500 hover:text-white hover:bg-white/10
                     transition-all duration-200"
        >
          {collapsed
            ? <ChevronRight size={18} />
            : <ChevronLeft size={18} />
          }
        </button>
      </div>
    </motion.aside>
  );
}