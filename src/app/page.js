'use client';

/**
 * Landing Page - Fixed hydration mismatch
 * Root cause: Framer Motion + template literal classNames with newlines
 * Fix: 'use client' directive + clean single-line className strings
 */

import { useRef } from 'react';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
import { ArrowRight, Zap, Shield, Clock, Star, MapPin, Smartphone, CheckCircle } from 'lucide-react';
import Footer from '../components/layout/Footer.js';

// ─── Animated Counter ─────────────────────────────────────────────────────────
function AnimatedCounter({ target, suffix = '', prefix = '' }) {
  const ref    = useRef(null);
  const inView = useInView(ref, { once: true });

  return (
    <span ref={ref}>
      {prefix}{inView ? target.toLocaleString() : 0}{suffix}
    </span>
  );
}

// ─── How It Works ─────────────────────────────────────────────────────────────
function HowItWorks() {
  const steps = [
    { step: '01', icon: '📍', title: 'Set Your Location',  desc: 'Share your delivery address and discover stores near you instantly.'                     },
    { step: '02', icon: '🛒', title: 'Choose & Order',     desc: 'Browse menus, add items to cart, apply promo codes, and checkout in seconds.'            },
    { step: '03', icon: '🚀', title: 'Track Live',         desc: 'Watch your rider move on the map in real-time. Get notified at every step.'              }
  ];

  return (
    <section id="how-it-works" className="py-20 px-4 sm:px-6 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-indigo-600 font-black text-sm uppercase tracking-widest">Simple Process</span>
          <h2 className="text-4xl sm:text-5xl font-black text-gray-900 mt-2 mb-4">How It Works</h2>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">From craving to doorstep in three easy steps</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step, i) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.2 }}
              className="text-center"
            >
              <div className="relative inline-block mb-6">
                <div className="w-28 h-28 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-indigo-200">
                  <span className="text-5xl">{step.icon}</span>
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-white border-2 border-indigo-500 rounded-xl flex items-center justify-center text-xs font-black text-indigo-600 shadow-sm">
                  {step.step}
                </div>
              </div>
              <h3 className="text-xl font-black text-gray-900 mb-3">{step.title}</h3>
              <p className="text-gray-500 leading-relaxed">{step.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Why Choose Us ────────────────────────────────────────────────────────────
function WhyChooseUs() {
  const features = [
    { icon: <Zap size={24} />,        title: 'Lightning Fast',        desc: 'Average delivery in under 30 minutes with smart routing',                       color: 'bg-indigo-100 text-indigo-600'  },
    { icon: <MapPin size={24} />,     title: 'Live GPS Tracking',     desc: 'Watch your rider on the map. Know exactly when it arrives',                     color: 'bg-blue-100 text-blue-600'      },
    { icon: <Shield size={24} />,     title: '100% Secure Payments',  desc: 'Razorpay powered. UPI, cards, wallets — all safe and encrypted',                color: 'bg-emerald-100 text-emerald-600' },
    { icon: <Clock size={24} />,      title: 'Always Available',      desc: 'Pharmacy and courier services available round the clock',                        color: 'bg-purple-100 text-purple-600'  },
    { icon: <Star size={24} />,       title: 'Verified Stores',       desc: 'Every store is quality-checked and approved by our team',                        color: 'bg-amber-100 text-amber-600'    },
    { icon: <Smartphone size={24} />, title: 'Smart Notifications',   desc: 'Real-time updates at every step — placed, prepared, out, done!',                color: 'bg-rose-100 text-rose-600'      }
  ];

  return (
    <section className="py-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-indigo-600 font-black text-sm uppercase tracking-widest">Our Promise</span>
          <h2 className="text-4xl sm:text-5xl font-black text-gray-900 mt-2 mb-4">Why Choose QuickDrop?</h2>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">Built for speed, trust, and convenience</p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat, i) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -4, boxShadow: '0 12px 40px rgba(0,0,0,0.08)' }}
              className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm transition-all duration-300"
            >
              <div className={`w-12 h-12 ${feat.color} rounded-xl flex items-center justify-center mb-4`}>
                {feat.icon}
              </div>
              <h3 className="text-lg font-black text-gray-900 mb-2">{feat.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{feat.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── For Stores ───────────────────────────────────────────────────────────────
function ForStores() {
  const benefits = [
    'Zero setup fees — list your store for free',
    'Real-time order management dashboard',
    'Instant payout settlements every week',
    'Smart analytics to grow your business',
    'Dedicated account manager support',
    'Marketing tools and featured listings'
  ];

  return (
    <section id="for-stores" className="py-20 px-4 sm:px-6 bg-gradient-to-br from-orange-50 to-red-50">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <span className="text-orange-600 font-black text-sm uppercase tracking-widest">For Businesses</span>
            <h2 className="text-4xl font-black text-gray-900 mt-2 mb-4">
              Grow Your Business<br />
              <span className="text-orange-500">With QuickDrop</span>
            </h2>
            <p className="text-gray-600 text-lg mb-8 leading-relaxed">
              Join 500+ stores delivering happiness to thousands of customers every day.
            </p>
            <ul className="space-y-3 mb-8">
              {benefits.map((b) => (
                <li key={b} className="flex items-center gap-3">
                  <CheckCircle size={18} className="text-orange-500 flex-shrink-0" />
                  <span className="text-gray-700 font-medium text-sm">{b}</span>
                </li>
              ))}
            </ul>
            <Link href="/register">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-orange-500 to-red-500 text-white font-black text-base rounded-2xl shadow-xl shadow-orange-200 transition-all duration-300"
              >
                🏪 List Your Store
                <ArrowRight size={20} />
              </motion.button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="grid grid-cols-2 gap-4"
          >
            {[
              { emoji: '📦', label: 'Orders Monthly',  value: '50,000+' },
              { emoji: '⭐', label: 'Avg Store Rating', value: '4.6★'   },
              { emoji: '💰', label: 'Avg Commission',   value: '15%'    },
              { emoji: '⚡', label: 'Payout Cycle',    value: 'Weekly'  }
            ].map((stat) => (
              <motion.div
                key={stat.label}
                whileHover={{ scale: 1.03 }}
                className="bg-white rounded-2xl border border-orange-100 p-6 text-center shadow-sm"
              >
                <div className="text-4xl mb-2">{stat.emoji}</div>
                <div className="text-2xl font-black text-orange-600 mb-1">{stat.value}</div>
                <div className="text-xs text-gray-500 font-medium">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ─── For Riders ───────────────────────────────────────────────────────────────
function ForRiders() {
  const perks = [
    { icon: '💰', title: 'Earn More',      desc: 'Base pay + distance + surge + tips + weekly bonuses' },
    { icon: '⏰', title: 'Flexible Hours', desc: 'Work when you want. Go online/offline with one tap'  },
    { icon: '🏆', title: 'Score & Grow',   desc: 'Performance scores unlock elite tier and bonuses'    },
    { icon: '📱', title: 'Smart App',      desc: 'Navigation, earnings tracker, and live support'      }
  ];

  return (
    <section id="for-riders" className="py-20 px-4 sm:px-6 bg-gradient-to-br from-emerald-50 to-teal-50">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="order-2 lg:order-1"
          >
            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl p-8 text-white shadow-2xl shadow-emerald-200">
              <p className="text-emerald-100 text-sm font-bold uppercase tracking-wider mb-2">Elite Rider · Daily Earnings</p>
              <p className="text-5xl font-black mb-1">₹2,450</p>
              <p className="text-emerald-200 text-sm">23 deliveries today · 4.9★ rating</p>
              <div className="grid grid-cols-3 gap-3 mt-6">
                {[
                  { label: 'Base',     value: '₹1,380' },
                  { label: 'Distance', value: '₹690'   },
                  { label: 'Bonus',    value: '₹380'   }
                ].map((item) => (
                  <div key={item.label} className="bg-white/10 rounded-xl p-3 text-center">
                    <p className="font-black text-lg">{item.value}</p>
                    <p className="text-emerald-200 text-xs">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <span className="text-emerald-600 font-black text-sm uppercase tracking-widest">Delivery Partners</span>
            <h2 className="text-4xl font-black text-gray-900 mt-2 mb-4">
              Ride With Us,<br />
              <span className="text-emerald-500">Earn More</span>
            </h2>
            <p className="text-gray-600 text-lg mb-8 leading-relaxed">
              Join 2000+ riders earning on their own schedule.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              {perks.map((perk) => (
                <div key={perk.title} className="flex items-start gap-3 p-4 bg-white rounded-2xl border border-emerald-100 shadow-sm">
                  <span className="text-2xl flex-shrink-0">{perk.icon}</span>
                  <div>
                    <p className="font-black text-gray-900 text-sm">{perk.title}</p>
                    <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">{perk.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/register">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-base rounded-2xl shadow-xl shadow-emerald-200 transition-all duration-300"
              >
                🏍️ Become a Rider
                <ArrowRight size={20} />
              </motion.button>
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ─── App Download ─────────────────────────────────────────────────────────────
function AppDownload() {
  return (
    <section className="py-20 px-4 sm:px-6 bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900">
      <div className="max-w-4xl mx-auto text-center">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}>
          <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 3, repeat: Infinity }} className="text-7xl mb-6">
            📱
          </motion.div>
          <h2 className="text-4xl sm:text-5xl font-black text-white mb-4">App Coming Soon</h2>
          <p className="text-indigo-200 text-lg mb-8 max-w-xl mx-auto">
            Our mobile app is in development. Enjoy the full experience on our mobile-optimized web app.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            {['🍎 App Store · Coming Soon', '▶ Play Store · Coming Soon'].map((store) => (
              <button
                key={store}
                disabled
                className="px-8 py-4 bg-white/10 border border-white/20 text-white font-bold rounded-2xl opacity-60 cursor-not-allowed"
              >
                {store}
              </button>
            ))}
          </div>
          <Link href="/register">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              className="px-10 py-4 bg-white text-indigo-700 font-black text-lg rounded-2xl shadow-2xl transition-all duration-300"
            >
              🚀 Try Web App Now — It&apos;s Free
            </motion.button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

// ─── Main Landing Page ────────────────────────────────────────────────────────
export default function LandingPage() {
  const categories = [
    { id: 'food',     emoji: '🍔', label: 'Food',     desc: 'Restaurants & Cafes',    time: '15–30 min', tc: 'text-orange-700',  bg: 'bg-orange-50',   border: 'border-orange-200',  grad: 'from-orange-400 to-red-500'    },
    { id: 'grocery',  emoji: '🛒', label: 'Grocery',  desc: 'Supermarkets & Kirana',  time: '10–20 min', tc: 'text-emerald-700', bg: 'bg-emerald-50',  border: 'border-emerald-200', grad: 'from-emerald-400 to-green-600' },
    { id: 'pharmacy', emoji: '💊', label: 'Pharmacy', desc: 'Medicines & Healthcare', time: '15–25 min', tc: 'text-blue-700',    bg: 'bg-blue-50',     border: 'border-blue-200',    grad: 'from-blue-400 to-cyan-500'     },
    { id: 'courier',  emoji: '📦', label: 'Courier',  desc: 'Parcel & Documents',     time: '30–60 min', tc: 'text-purple-700',  bg: 'bg-purple-50',   border: 'border-purple-200',  grad: 'from-purple-400 to-violet-600' }
  ];

  return (
    <div className="min-h-screen">

      {/* ── Navbar ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
              <span className="text-xl">⚡</span>
            </div>
            <span className="font-black text-xl text-gray-900">
              Quick<span className="text-indigo-600">Drop</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6 text-sm font-semibold text-gray-600">
            <a href="#how-it-works" className="hover:text-indigo-600 transition-colors">How It Works</a>
            <a href="#for-stores"   className="hover:text-indigo-600 transition-colors">For Stores</a>
            <a href="#for-riders"   className="hover:text-indigo-600 transition-colors">For Riders</a>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/login">
              <button className="px-4 py-2 text-sm font-bold text-gray-700 hover:text-indigo-600 transition-colors">
                Login
              </button>
            </Link>
            <Link href="/register">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
                className="px-5 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-black rounded-xl shadow-md shadow-indigo-200 transition-all duration-300"
              >
                Get Started →
              </motion.button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16 bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900">

        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '40px 40px' }}
        />

        {/* Orbs — no motion to avoid hydration issues */}
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-indigo-500 rounded-full filter blur-3xl opacity-30 pointer-events-none" />
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-purple-500 rounded-full filter blur-3xl opacity-20 pointer-events-none" />

        {/* Floating emojis */}
        {[
          { e: '🍔', l: '8%',  t: '20%' },
          { e: '🛒', l: '85%', t: '25%' },
          { e: '💊', l: '12%', t: '65%' },
          { e: '📦', l: '80%', t: '60%' },
          { e: '🍕', l: '5%',  t: '42%' },
          { e: '🏍️', l: '50%', t: '10%' },
          { e: '⭐', l: '70%', t: '78%' },
          { e: '🥗', l: '90%', t: '40%' }
        ].map((item, i) => (
          <motion.div
            key={i}
            animate={{ y: [0, -20, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 4 + i * 0.3, repeat: Infinity, delay: i * 0.4 }}
            className="absolute text-3xl select-none pointer-events-none"
            style={{ left: item.l, top: item.t }}
          >
            {item.e}
          </motion.div>
        ))}

        {/* Hero content */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 text-center py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full text-white text-sm font-bold mb-8"
          >
            <Zap size={14} className="text-yellow-400" />
            Delivering in under 30 minutes
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-5xl sm:text-7xl md:text-8xl font-black text-white leading-tight mb-6"
          >
            Deliver{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400">
              Anything
            </span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
              Anywhere
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-xl text-indigo-200 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Food, groceries, medicines, and parcels — all delivered to your door with real-time GPS tracking.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
          >
            <Link href="/register">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-3 px-8 py-4 bg-white text-indigo-700 font-black text-lg rounded-2xl shadow-2xl transition-all duration-300"
              >
                🚀 Order Now — It&apos;s Free
                <ArrowRight size={20} />
              </motion.button>
            </Link>
            <a href="#how-it-works">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-3 px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/30 text-white font-bold text-lg rounded-2xl transition-all duration-300"
              >
                ▶ See How It Works
              </motion.button>
            </a>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-8 bg-white/10 backdrop-blur-sm border border-white/20 rounded-3xl p-8"
          >
            {[
              { label: 'Partner Stores',  value: '500+' },
              { label: 'Active Riders',   value: '2000+'},
              { label: 'Happy Orders',    value: '50K+' },
              { label: 'Average Rating',  value: '4.8★' }
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl sm:text-4xl font-black text-white">{stat.value}</div>
                <div className="text-sm text-indigo-200 font-medium mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Categories ── */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-4xl sm:text-5xl font-black text-gray-900 mb-3">What Do You Need?</h2>
            <p className="text-gray-500 text-lg">From hot meals to cold medicines</p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categories.map((cat, i) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -6, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`relative cursor-pointer rounded-3xl p-6 border-2 ${cat.bg} ${cat.border} shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group`}
              >
                <div className={`absolute -right-6 -top-6 w-32 h-32 bg-gradient-to-br ${cat.grad} rounded-full opacity-10 group-hover:opacity-20 transition-opacity duration-300`} />
                <motion.div
                  animate={{ rotate: [0, 5, -5, 0] }}
                  transition={{ duration: 3, repeat: Infinity, delay: i * 0.5 }}
                  className="text-5xl mb-4"
                >
                  {cat.emoji}
                </motion.div>
                <h3 className={`text-xl font-black ${cat.tc} mb-1`}>{cat.label}</h3>
                <p className="text-gray-500 text-sm mb-4">{cat.desc}</p>
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${cat.tc}`}>⚡ {cat.time}</span>
                  <Link href={`/stores?category=${cat.id}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-gradient-to-br ${cat.grad} text-white text-sm`}>
                      →
                    </div>
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <HowItWorks />
      <WhyChooseUs />
      <ForStores />
      <ForRiders />
      <AppDownload />
      <Footer />
    </div>
  );
}