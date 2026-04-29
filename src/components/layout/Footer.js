'use client';

/**
 * Landing Page Footer
 * Links, social icons, and brand info
 */

import Link from 'next/link';
import { motion } from 'framer-motion';

const FOOTER_LINKS = {
  Company: [
    { label: 'About Us',    href: '#' },
    { label: 'Careers',     href: '#' },
    { label: 'Press',       href: '#' },
    { label: 'Blog',        href: '#' }
  ],
  Services: [
    { label: 'Food Delivery',    href: '#' },
    { label: 'Grocery',          href: '#' },
    { label: 'Pharmacy',         href: '#' },
    { label: 'Courier',          href: '#' }
  ],
  Partners: [
    { label: 'List Your Store',  href: '/register' },
    { label: 'Become a Rider',   href: '/register' },
    { label: 'Partner Benefits', href: '#' },
    { label: 'Partner Portal',   href: '/login'    }
  ],
  Support: [
    { label: 'Help Center',      href: '#' },
    { label: 'Contact Us',       href: '#' },
    { label: 'Privacy Policy',   href: '#' },
    { label: 'Terms of Service', href: '#' }
  ]
};

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-8">

        {/* ── Top Section ── */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">

          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600
                              rounded-xl flex items-center justify-center">
                <span className="text-xl">⚡</span>
              </div>
              <span className="font-black text-xl text-white">
                Quick<span className="text-indigo-400">Drop</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed mb-4">
              Delivering happiness to your doorstep. Food, groceries, medicines and more.
            </p>
            {/* Social Icons */}
            <div className="flex items-center gap-3">
              {['𝕏', 'in', 'f', '▶'].map((social) => (
                <motion.a
                  key={social}
                  href="#"
                  whileHover={{ scale: 1.1, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-8 h-8 bg-white/10 hover:bg-indigo-600
                             rounded-lg flex items-center justify-center
                             text-sm font-bold text-white transition-all duration-200"
                >
                  {social}
                </motion.a>
              ))}
            </div>
          </div>

          {/* Links */}
          {Object.entries(FOOTER_LINKS).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-white font-black text-sm uppercase tracking-wider mb-4">
                {category}
              </h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm hover:text-indigo-400 transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* ── App Download Banner ── */}
        <div className="bg-gradient-to-r from-indigo-900/50 to-purple-900/50
                        border border-indigo-800/50 rounded-2xl p-6 mb-8
                        flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-white font-black text-lg">Download the App</h3>
            <p className="text-gray-400 text-sm">Track your orders in real-time on mobile</p>
          </div>
          <div className="flex gap-3">
            {['🍎 App Store', '▶ Play Store'].map((store) => (
              <motion.button
                key={store}
                whileHover={{ scale: 1.05, y: -1 }}
                whileTap={{ scale: 0.95 }}
                className="px-4 py-2 bg-white/10 hover:bg-white/20
                           border border-white/20 text-white text-sm font-bold
                           rounded-xl transition-all duration-200"
              >
                {store}
              </motion.button>
            ))}
          </div>
        </div>

        {/* ── Bottom Bar ── */}
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row
                        items-center justify-between gap-3">
          <p className="text-sm text-center sm:text-left">
            © {new Date().getFullYear()} QuickDrop. All rights reserved.
          </p>
          <div className="flex items-center gap-2 text-sm">
            <span>Made with</span>
            <motion.span
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              ❤️
            </motion.span>
            <span>in India 🇮🇳</span>
          </div>
        </div>

      </div>
    </footer>
  );
}