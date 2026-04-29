'use client';

/**
 * Mobile Bottom Navigation
 * Fixed bottom tab bar for customer mobile view
 * Shows active state with animations
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Search, ShoppingCart, ClipboardList, User } from 'lucide-react';
import { useCart } from '../../hooks/useCart.js';
import { NotifBadge } from '../ui/Badge.js';

const NAV_ITEMS = [
  { href: '/home',   icon: Home,          label: 'Home'   },
  { href: '/search', icon: Search,        label: 'Search' },
  { href: '/cart',   icon: ShoppingCart,  label: 'Cart',   badge: true },
  { href: '/orders', icon: ClipboardList, label: 'Orders' },
  { href: '/profile',icon: User,          label: 'Profile'}
];

export default function MobileNav() {
  const pathname = usePathname();
  const { itemCount } = useCart();

  // Don't show on certain pages
  const hiddenPaths = ['/login', '/register', '/checkout', '/tracking'];
  if (hiddenPaths.some(p => pathname.startsWith(p))) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 sm:hidden
                    bg-white/95 backdrop-blur-md border-t border-gray-100
                    safe-area-pb shadow-2xl shadow-black/10">
      <div className="flex items-center justify-around px-2 pt-2 pb-safe">
        {NAV_ITEMS.map(({ href, icon: Icon, label, badge }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/');
          const badgeCount = badge ? itemCount : 0;

          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center justify-center gap-1
                         flex-1 py-1 relative min-w-0"
            >
              {/* Active background pill */}
              <AnimatePresence>
                {isActive && (
                  <motion.div
                    layoutId="mobile-nav-active"
                    className="absolute inset-x-1 top-0 h-1 bg-indigo-500 rounded-b-full"
                    transition={{ type: 'spring', duration: 0.4 }}
                  />
                )}
              </AnimatePresence>

              {/* Icon + Badge */}
              <div className="relative">
                <motion.div
                  animate={{
                    scale: isActive ? 1.15 : 1,
                    color: isActive ? '#6366f1' : '#9ca3af'
                  }}
                  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                >
                  <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                </motion.div>

                {/* Badge count */}
                {badgeCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1.5 -right-1.5"
                  >
                    <NotifBadge count={badgeCount} />
                  </motion.span>
                )}
              </div>

              {/* Label */}
              <motion.span
                animate={{
                  color:    isActive ? '#6366f1' : '#9ca3af',
                  fontWeight: isActive ? 700 : 500
                }}
                className="text-xs leading-none"
              >
                {label}
              </motion.span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}