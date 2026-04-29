'use client';

/**
 * Customer-facing Navbar
 * Sticky top navigation for the customer portal
 * Shows logo, location, search, cart, and notifications
 */

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingCart, Bell, Search, MapPin,
  User, ChevronDown, Menu, X, LogOut,
  Package, Heart, Wallet
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useCart } from '../../hooks/useCart.js';
import { NotifBadge } from '../ui/Badge.js';
import Avatar from '../ui/Avatar.js';

export default function Navbar() {
  const router = useRouter();
  const { user, logout, isLoggedIn } = useAuth();
  const { itemCount } = useCart();

  const [scrolled,       setScrolled]       = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen,    setProfileOpen]    = useState(false);
  const [unreadCount]                       = useState(3); // Will connect to NotificationContext

  // ── Detect scroll for glass effect ───────────────────────────────────────
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // ── Close menus on route change ───────────────────────────────────────────
  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileOpen(false);
  }, []);

  const navLinks = [
    { href: '/home',    label: 'Home'      },
    { href: '/search',  label: 'Search'    },
    { href: '/orders',  label: 'My Orders' },
    { href: '/offers',  label: '🎟️ Offers' }
  ];

  const profileMenuItems = [
    { icon: <User size={15} />,    label: 'My Profile',  href: '/profile' },
    { icon: <Package size={15} />, label: 'My Orders',   href: '/orders'  },
    { icon: <Heart size={15} />,   label: 'Saved Stores',href: '/profile' },
    { icon: <Wallet size={15} />,  label: 'Wallet',      href: '/wallet'  }
  ];

  return (
    <>
      <motion.header
        initial={false}
        animate={{
          backgroundColor: scrolled ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,1)',
          boxShadow: scrolled ? '0 4px 30px rgba(0,0,0,0.08)' : '0 1px 0 rgba(0,0,0,0.06)'
        }}
        className="fixed top-0 left-0 right-0 z-40 backdrop-blur-md transition-all duration-300"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">

            {/* ── Logo ── */}
            <Link href={isLoggedIn ? '/home' : '/'} className="flex items-center gap-2 flex-shrink-0">
              <motion.div
                whileHover={{ rotate: 10, scale: 1.1 }}
                className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600
                           rounded-xl flex items-center justify-center shadow-md shadow-indigo-200"
              >
                <span className="text-xl">⚡</span>
              </motion.div>
              <span className="font-black text-xl text-gray-900 hidden sm:block">
                Quick<span className="text-indigo-600">Drop</span>
              </span>
            </Link>

            {/* ── Location (mobile) ── */}
            {isLoggedIn && (
              <button className="flex items-center gap-1.5 text-sm font-semibold text-gray-700
                                 hover:text-indigo-600 transition-colors sm:hidden max-w-[140px]">
                <MapPin size={14} className="text-indigo-500 flex-shrink-0" />
                <span className="truncate">Koramangala</span>
                <ChevronDown size={12} className="flex-shrink-0" />
              </button>
            )}

            {/* ── Desktop Nav Links ── */}
            {isLoggedIn && (
              <nav className="hidden md:flex items-center gap-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="px-4 py-2 text-sm font-semibold text-gray-600
                               hover:text-indigo-600 hover:bg-indigo-50
                               rounded-xl transition-all duration-200"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            )}

            {/* ── Right Actions ── */}
            <div className="flex items-center gap-2">

              {/* Search button */}
              {isLoggedIn && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => router.push('/search')}
                  className="w-9 h-9 flex items-center justify-center rounded-xl
                             bg-gray-100 hover:bg-indigo-50 hover:text-indigo-600
                             text-gray-600 transition-all duration-200"
                >
                  <Search size={18} />
                </motion.button>
              )}

              {isLoggedIn ? (
                <>
                  {/* Notifications */}
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="relative"
                  >
                    <button
                      className="w-9 h-9 flex items-center justify-center rounded-xl
                                 bg-gray-100 hover:bg-indigo-50 hover:text-indigo-600
                                 text-gray-600 transition-all duration-200"
                    >
                      <Bell size={18} />
                    </button>
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1">
                        <NotifBadge count={unreadCount} />
                      </span>
                    )}
                  </motion.div>

                  {/* Cart */}
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="relative"
                  >
                    <Link
                      href="/cart"
                      className="w-9 h-9 flex items-center justify-center rounded-xl
                                 bg-gray-100 hover:bg-indigo-50 hover:text-indigo-600
                                 text-gray-600 transition-all duration-200"
                    >
                      <ShoppingCart size={18} />
                    </Link>
                    {itemCount > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-1 -right-1"
                      >
                        <NotifBadge count={itemCount} />
                      </motion.span>
                    )}
                  </motion.div>

                  {/* Profile Menu */}
                  <div className="relative">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setProfileOpen(!profileOpen)}
                      className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-2xl
                                 hover:bg-gray-100 transition-all duration-200"
                    >
                      <Avatar
                        src={user?.avatarUrl}
                        name={user?.name || 'User'}
                        size="sm"
                        status="online"
                      />
                      <span className="hidden sm:block text-sm font-bold text-gray-800 max-w-[80px] truncate">
                        {user?.name?.split(' ')[0] || 'Me'}
                      </span>
                      <ChevronDown size={14} className={`hidden sm:block text-gray-500 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
                    </motion.button>

                    {/* Profile Dropdown */}
                    <AnimatePresence>
                      {profileOpen && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: 8 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: 8 }}
                          transition={{ duration: 0.15 }}
                          className="absolute right-0 mt-2 w-56 bg-white rounded-2xl
                                     shadow-xl ring-1 ring-black/5 overflow-hidden z-50"
                        >
                          {/* User info header */}
                          <div className="px-4 py-3 bg-gradient-to-r from-indigo-50 to-purple-50
                                          border-b border-gray-100">
                            <p className="text-sm font-black text-gray-900 truncate">
                              {user?.name || 'User'}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              +91 {user?.phone}
                            </p>
                          </div>

                          {/* Menu items */}
                          <div className="py-1.5 px-1.5 space-y-0.5">
                            {profileMenuItems.map((item) => (
                              <Link
                                key={item.href + item.label}
                                href={item.href}
                                onClick={() => setProfileOpen(false)}
                                className="flex items-center gap-3 px-3 py-2.5 text-sm font-semibold
                                           text-gray-700 rounded-xl hover:bg-gray-50
                                           transition-colors duration-150"
                              >
                                <span className="text-gray-500">{item.icon}</span>
                                {item.label}
                              </Link>
                            ))}
                          </div>

                          {/* Logout */}
                          <div className="px-1.5 pb-1.5 border-t border-gray-100 pt-1">
                            <button
                              onClick={() => { logout(); setProfileOpen(false); }}
                              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm
                                         font-semibold text-red-600 rounded-xl
                                         hover:bg-red-50 transition-colors duration-150"
                            >
                              <LogOut size={15} />
                              Logout
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              ) : (
                /* Login / Register buttons */
                <div className="flex items-center gap-2">
                  <Link
                    href="/login"
                    className="px-4 py-2 text-sm font-bold text-gray-700
                               hover:text-indigo-600 transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 text-sm font-bold text-white
                               bg-gradient-to-r from-indigo-500 to-purple-600
                               rounded-xl shadow-md hover:shadow-lg
                               transition-all duration-200"
                  >
                    Get Started
                  </Link>
                </div>
              )}

              {/* Mobile hamburger */}
              {isLoggedIn && (
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden w-9 h-9 flex items-center justify-center
                             rounded-xl bg-gray-100 text-gray-700"
                >
                  {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                </motion.button>
              )}
            </div>
          </div>
        </div>

        {/* ── Mobile Menu ── */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden border-t border-gray-100 overflow-hidden bg-white"
            >
              <div className="px-4 py-3 space-y-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-3 text-sm font-bold text-gray-700
                               hover:text-indigo-600 hover:bg-indigo-50
                               rounded-xl transition-all"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Spacer to prevent content going under fixed navbar */}
      <div className="h-16" />
    </>
  );
}