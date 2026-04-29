'use client';

/**
 * Banner Slider Component
 * Auto-sliding promotional banners with dot navigation
 * and touch/swipe support
 */

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// ─── Default Banners ──────────────────────────────────────────────────────────
const DEFAULT_BANNERS = [
  {
    id:       1,
    title:    '50% OFF First Order!',
    subtitle: 'Use code FIRST50 · Max discount ₹100',
    emoji:    '🎉',
    gradient: 'from-indigo-600 via-purple-600 to-violet-600',
    cta:      'Order Now',
    ctaHref:  '/home',
    badge:    'Limited Time'
  },
  {
    id:       2,
    title:    'Free Delivery on Groceries',
    subtitle: 'On orders above ₹199 · Use FREEDEL',
    emoji:    '🛒',
    gradient: 'from-emerald-500 via-teal-500 to-cyan-600',
    cta:      'Shop Groceries',
    ctaHref:  '/stores?category=grocery',
    badge:    'New Offer'
  },
  {
    id:       3,
    title:    'Medicines in 15 Minutes',
    subtitle: 'Quick pharmacy delivery · Available 24/7',
    emoji:    '💊',
    gradient: 'from-blue-500 via-indigo-500 to-purple-600',
    cta:      'Order Medicine',
    ctaHref:  '/stores?category=pharmacy',
    badge:    'Fast Delivery'
  }
];

// ─── Slide variants ───────────────────────────────────────────────────────────
const slideVariants = {
  enter:  (dir) => ({ x: dir > 0 ?  '100%' : '-100%', opacity: 0 }),
  center: {          x: 0,                              opacity: 1 },
  exit:   (dir) => ({ x: dir > 0 ? '-100%' :  '100%', opacity: 0 })
};

export default function BannerSlider({ banners = DEFAULT_BANNERS, autoPlay = true, interval = 4000 }) {
  const [[current, direction], setCurrent] = useState([0, 0]);

  // ── Auto-advance slides ───────────────────────────────────────────────────
  const next = useCallback(() => {
    setCurrent(([curr]) => [(curr + 1) % banners.length, 1]);
  }, [banners.length]);

  const prev = useCallback(() => {
    setCurrent(([curr]) => [(curr - 1 + banners.length) % banners.length, -1]);
  }, [banners.length]);

  const goTo = useCallback((idx) => {
    setCurrent(([curr]) => [idx, idx > curr ? 1 : -1]);
  }, []);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(next, interval);
    return () => clearInterval(timer);
  }, [next, autoPlay, interval]);

  const banner = banners[current];

  return (
    <div className="relative w-full rounded-3xl overflow-hidden shadow-xl"
         style={{ height: '200px' }}>

      {/* ── Slide ── */}
      <AnimatePresence initial={false} custom={direction} mode="popLayout">
        <motion.div
          key={current}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: 'tween', duration: 0.4, ease: 'easeInOut' }}
          className={`
            absolute inset-0 bg-gradient-to-r ${banner.gradient}
            flex items-center justify-between px-6 sm:px-10
          `}
        >
          {/* Background decorations */}
          <div className="absolute right-0 top-0 w-48 h-48 bg-white/10 rounded-full
                          -translate-y-1/2 translate-x-1/3" />
          <div className="absolute right-20 bottom-0 w-32 h-32 bg-white/5 rounded-full
                          translate-y-1/2" />

          {/* Left: Text */}
          <div className="z-10 flex-1">
            <span className="inline-block text-xs font-black text-white/80
                             bg-white/20 px-3 py-1 rounded-full mb-3 uppercase tracking-wider">
              {banner.badge}
            </span>
            <h3 className="text-white font-black text-xl sm:text-2xl leading-tight mb-1">
              {banner.title}
            </h3>
            <p className="text-white/80 text-sm font-medium mb-4">
              {banner.subtitle}
            </p>
            <motion.a
              href={banner.ctaHref}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center gap-2 px-5 py-2
                         bg-white text-gray-900 font-black text-sm
                         rounded-xl shadow-lg hover:shadow-xl
                         transition-all duration-200"
            >
              {banner.cta} →
            </motion.a>
          </div>

          {/* Right: Emoji */}
          <motion.div
            animate={{ y: [0, -10, 0], rotate: [-5, 5, -5] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="text-6xl sm:text-8xl z-10 ml-4 flex-shrink-0"
          >
            {banner.emoji}
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* ── Prev / Next arrows ── */}
      {banners.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20
                       w-8 h-8 bg-white/20 hover:bg-white/40
                       rounded-full flex items-center justify-center
                       text-white transition-all duration-200 backdrop-blur-sm"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={next}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20
                       w-8 h-8 bg-white/20 hover:bg-white/40
                       rounded-full flex items-center justify-center
                       text-white transition-all duration-200 backdrop-blur-sm"
          >
            <ChevronRight size={18} />
          </button>
        </>
      )}

      {/* ── Dot indicators ── */}
      {banners.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
          {banners.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`
                h-1.5 rounded-full transition-all duration-300 bg-white
                ${i === current ? 'w-6 opacity-100' : 'w-1.5 opacity-50'}
              `}
            />
          ))}
        </div>
      )}
    </div>
  );
}