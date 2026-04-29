'use client';

/**
 * Support Agent Sidebar
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { LayoutDashboard, Ticket, LogOut, HeadphonesIcon } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';

const NAV_ITEMS = [
  { href: '/support/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard', desc: 'Queue overview'       },
  { href: '/support/tickets',   icon: <Ticket size={20} />,          label: 'Tickets',   desc: 'All support tickets'  }
];

export default function SupportSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="fixed left-0 top-0 h-full w-60 z-30 flex flex-col
                      bg-white border-r border-gray-100 shadow-sm">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500
                        rounded-xl flex items-center justify-center shadow-md">
          <HeadphonesIcon size={20} className="text-white" />
        </div>
        <div>
          <p className="font-black text-gray-900 text-sm">Support</p>
          <p className="text-xs text-gray-500 truncate max-w-[110px]">
            {user?.name || 'Agent'}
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
                    ? 'bg-blue-50 text-blue-600 border border-blue-100'
                    : 'text-gray-600 hover:bg-gray-50'
                  }
                `}
              >
                <span className={`flex-shrink-0 ${isActive ? 'text-blue-500' : 'text-gray-400'}`}>
                  {item.icon}
                </span>
                <div>
                  <p className="text-sm font-bold">{item.label}</p>
                  <p className={`text-xs ${isActive ? 'text-blue-400' : 'text-gray-400'}`}>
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