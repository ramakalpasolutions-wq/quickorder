'use client';

/**
 * Regional Manager Sidebar
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { LayoutDashboard, Store, Bike, ShoppingBag, LogOut, MapPin } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';

const NAV_ITEMS = [
  { href: '/regional/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard', desc: 'Regional overview' },
  { href: '/regional/stores',    icon: <Store size={20} />,           label: 'Stores',    desc: 'Manage stores'    },
  { href: '/regional/riders',    icon: <Bike size={20} />,            label: 'Riders',    desc: 'Manage riders'    },
  { href: '/regional/orders',    icon: <ShoppingBag size={20} />,     label: 'Orders',    desc: 'All orders'       }
];
export default function RegionalSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="fixed left-0 top-0 h-full w-60 z-30 flex flex-col
                      bg-white border-r border-gray-100 shadow-sm">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100">
        <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-violet-600
                        rounded-xl flex items-center justify-center shadow-md">
          <MapPin size={20} className="text-white" />
        </div>
        <div>
          <p className="font-black text-gray-900 text-sm">Regional</p>
          <p className="text-xs text-gray-500 truncate max-w-[110px]">
            {user?.name || 'Manager'}
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.97 }}
                className={`
                  flex items-center gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer
                  ${isActive
                    ? 'bg-purple-50 text-purple-600 border border-purple-100'
                    : 'text-gray-600 hover:bg-gray-50'
                  }
                `}
              >
                <span className={`flex-shrink-0 ${isActive ? 'text-purple-500' : 'text-gray-400'}`}>
                  {item.icon}
                </span>
                <div>
                  <p className="text-sm font-bold">{item.label}</p>
                  <p className={`text-xs ${isActive ? 'text-purple-400' : 'text-gray-400'}`}>
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-gray-100">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
                     text-gray-500 hover:bg-red-50 hover:text-red-600 transition-all"
        >
          <LogOut size={18} />
          <span className="text-sm font-semibold">Logout</span>
        </button>
      </div>
    </aside>
  );
}