'use client';

/**
 * Hero Section Component
 * Landing page hero with animated floating emojis,
 * gradient background, stats counter, and CTA buttons
 */

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, useAnimation, useInView } from 'framer-motion';
import { useRef } from 'react';
import { ArrowRight, Star, Zap, Shield } from 'lucide-react';

// ─── Animated Counter Hook ────────────────────────────────────────────────────
function useCounter(target, duration = 2000, startOnView = true) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView && startOnView) return;

    let startTime = null;
    const startValue = 0;

    const animate = (currentTime) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(animate);
    };

    requestAnimationFrame(animate);
  }, [inView, target, duration, startOnView]);

  return { count, ref };
}

// ─── Floating Emoji ───────────────────────────────────────────────────────────
function FloatingEmoji({ emoji, x, y, delay, duration = 4 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{
        opacity: [0, 1, 1, 0],
        y:       [20, 0, -20, -40],
        x:       [0, 5, -5, 0],
        rotate:  [0, 10, -10, 0]
      }}
      transition={{
        duration,
        delay,
        repeat:    Infinity,
        repeatDelay: 2,
        ease: 'easeInOut'
      }}
      className="absolute text-3xl select-none pointer-events-none"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      {emoji}
    </motion.div>
  );
}

// ─── Stats Item ───────────────────────────────────────────────────────────────
function StatItem({ target, suffix, label, prefix = '' }) {
  const { count, ref } = useCounter(target);

  return (
    <div ref={ref} className="text-center">
      <div className="text-3xl sm:text-4xl font-black text-white">
        {prefix}{count.toLocaleString()}{suffix}
      </div>
      <div className="text-sm text-indigo-200 font-medium mt-1">{label}</div>
    </div>
  );
}

// ─── Main Hero Component ──────────────────────────────────────────────────────
export default function HeroSection() {
  const floatingEmojis = [
    { emoji: '🍔', x: 8,  y: 15, delay: 0    },
    { emoji: '🛒', x: 85, y: 20, delay: 0.5  },
    { emoji: '💊', x: 15, y: 65, delay: 1.0  },
    { emoji: '📦', x: 80, y: 60, delay: 1.5  },
    { emoji: '🍕', x: 5,  y: 40, delay: 2.0  },
    { emoji: '🥗', x: 90, y: 40, delay: 0.8  },
    { emoji: '🏍️', x: 50, y: 8,  delay: 0.3  },
    { emoji: '⭐', x: 70, y: 80, delay: 1.2  },
    { emoji: '🍜', x: 25, y: 85, delay: 1.8  },
    { emoji: '🥤', x: 60, y: 75, delay: 0.6  }
  ];

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden
                        bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900">

      {/* ── Background grid pattern ── */}
      <div className="absolute inset-0 opacity-10"
           style={{
             backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
             backgroundSize: '40px 40px'
           }} />

      {/* ── Gradient orbs ── */}
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-1/4 -left-20 w-96 h-96 bg-indigo-500
                   rounded-full filter blur-3xl opacity-30"
      />
      <motion.div
        animate={{ scale: [1.2, 1, 1.2], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute bottom-1/4 -right-20 w-96 h-96 bg-purple-500
                   rounded-full filter blur-3xl opacity-20"
      />

      {/* ── Floating Emojis ── */}
      {floatingEmojis.map((item, i) => (
        <FloatingEmoji key={i} {...item} />
      ))}

      {/* ── Main Content ── */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center py-20">

        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-4 py-2
                     bg-white/10 backdrop-blur-sm border border-white/20
                     rounded-full text-white text-sm font-bold mb-8"
        >
          <Zap size={14} className="text-yellow-400" />
          Delivering in under 30 minutes
          <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black
                     text-white leading-tight mb-6"
        >
          Deliver{' '}
          <span className="text-transparent bg-clip-text
                           bg-gradient-to-r from-yellow-400 via-orange-400 to-pink-400">
            Anything
          </span>
          <br />
          <span className="text-transparent bg-clip-text
                           bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400">
            Anywhere
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-xl text-indigo-200 max-w-2xl mx-auto mb-10 leading-relaxed"
        >
          Food, groceries, medicines, and parcels — all delivered
          to your door with real-time GPS tracking.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
        >
          <Link href="/register">
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: '0 20px 60px rgba(99,102,241,0.5)' }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-3 px-8 py-4 bg-white text-indigo-700
                         font-black text-lg rounded-2xl shadow-2xl
                         transition-all duration-300"
            >
              🚀 Order Now
              <ArrowRight size={20} />
            </motion.button>
          </Link>

          <Link href="#how-it-works">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-3 px-8 py-4
                         bg-white/10 hover:bg-white/20 backdrop-blur-sm
                         border border-white/30 text-white
                         font-bold text-lg rounded-2xl
                         transition-all duration-300"
            >
              ▶ See How It Works
            </motion.button>
          </Link>
        </motion.div>

        {/* Trust badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex flex-wrap items-center justify-center gap-6 mb-16"
        >
          {[
            { icon: <Star size={14} className="text-yellow-400" />, text: '4.8★ Rating' },
            { icon: <Shield size={14} className="text-emerald-400" />, text: '100% Secure' },
            { icon: <Zap size={14} className="text-blue-400" />, text: 'Live Tracking' }
          ].map((badge) => (
            <div key={badge.text}
                 className="flex items-center gap-2 text-sm text-indigo-200 font-semibold">
              {badge.icon}
              {badge.text}
            </div>
          ))}
        </motion.div>

        {/* Stats Counter */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-8
                     bg-white/10 backdrop-blur-sm border border-white/20
                     rounded-3xl p-8"
        >
          <StatItem target={500}   suffix="+"  label="Partner Stores"    />
          <StatItem target={2000}  suffix="+"  label="Active Riders"     />
          <StatItem target={50000} suffix="+"  label="Orders Delivered"  />
          <StatItem target={4.8}   suffix="★"  label="Average Rating" prefix="" />
        </motion.div>

      </div>

      {/* ── Scroll indicator ── */}
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2
                   flex flex-col items-center gap-2 text-white/50"
      >
        <span className="text-xs font-medium">Scroll to explore</span>
        <div className="w-5 h-8 border-2 border-white/30 rounded-full
                        flex items-start justify-center pt-1.5">
          <div className="w-1 h-2 bg-white/50 rounded-full" />
        </div>
      </motion.div>
    </section>
  );
}