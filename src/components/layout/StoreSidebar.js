'use client';

/**
 * Store Owner Sidebar
 * Navigation panel for the store management portal
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Package, ShoppingBag,
  DollarSign, Archive, Settings, LogOut, Store
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';

const NAV_ITEMS = [
  { href: '/store/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard', desc: 'Overview & live orders' },
  { href: '/store/products',  icon: <Package size={20} />,         label: 'Products',  desc: 'Manage your menu'     },
  { href: '/store/orders',    icon: <ShoppingBag size={20} />,     label: 'Orders',    desc: 'Track all orders'     },
  { href: '/store/earnings',  icon: <DollarSign size={20} />,      label: 'Earnings',  desc: 'Revenue & payouts'    },
  { href: '/store/inventory', icon: <Archive size={20} />,          label: 'Inventory', desc: 'Stock management'     },
  { href: '/store/settings',  icon: <Settings size={20} />,         label: 'Settings',  desc: 'Store configuration'  }
];

export default function StoreSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="fixed left-0 top-0 h-full w-60 z-30 flex flex-col
                      bg-white border-r border-gray-100 shadow-sm">
      {/* ── Logo ── */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100">
        <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-pink-500
                        rounded-xl flex items-center justify-center shadow-md">
          <Store size={20} className="text-white" />
        </div>
        <div>
          <p className="font-black text-gray-900 text-sm leading-tight">Store Panel</p>
          <p className="text-xs text-gray-500 truncate max-w-[110px]">
            {user?.name || 'Store Owner'}
          </p>
        </div>
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.97 }}
                className={`
                  flex items-center gap-3 px-3 py-3 rounded-xl
                  transition-all duration-200 cursor-pointer group
                  ${isActive
                    ? 'bg-orange-50 text-orange-600 border border-orange-100'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }
                `}
              >
                <span className={`flex-shrink-0 transition-colors ${
                  isActive ? 'text-orange-500' : 'text-gray-400 group-hover:text-gray-600'
                }`}>
                  {item.icon}
                </span>
                <div>
                  <p className="text-sm font-bold leading-tight">{item.label}</p>
                  <p className={`text-xs transition-colors ${
                    isActive ? 'text-orange-400' : 'text-gray-400'
                  }`}>
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* ── Logout ── */}
      <div className="p-3 border-t border-gray-100">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
                     text-gray-500 hover:bg-red-50 hover:text-red-600
                     transition-all duration-200"
        >
          <LogOut size={18} />
          <span className="text-sm font-semibold">Logout</span>
        </button>
      </div>
    </aside>
  );
}