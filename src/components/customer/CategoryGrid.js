'use client';

/**
 * Category Grid Component
 * Shows delivery categories (Food, Grocery, Pharmacy, Courier)
 * with animated cards and hover effects
 */

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

// ─── Category Data ────────────────────────────────────────────────────────────
const CATEGORIES = [
  {
    id:          'food',
    emoji:       '🍔',
    label:       'Food',
    description: 'Restaurants & Cafes',
    gradient:    'from-orange-400 to-red-500',
    bgGradient:  'from-orange-50 to-red-50',
    borderColor: 'border-orange-200',
    textColor:   'text-orange-700',
    features:    ['Pizza', 'Burgers', 'Biryani', 'Thali'],
    deliveryTime:'15-30 min'
  },
  {
    id:          'grocery',
    emoji:       '🛒',
    label:       'Grocery',
    description: 'Fresh & Daily Essentials',
    gradient:    'from-emerald-400 to-green-600',
    bgGradient:  'from-emerald-50 to-green-50',
    borderColor: 'border-emerald-200',
    textColor:   'text-emerald-700',
    features:    ['Fruits', 'Dairy', 'Vegetables', 'Grains'],
    deliveryTime:'10-20 min'
  },
  {
    id:          'pharmacy',
    emoji:       '💊',
    label:       'Pharmacy',
    description: 'Medicines & Healthcare',
    gradient:    'from-blue-400 to-cyan-500',
    bgGradient:  'from-blue-50 to-cyan-50',
    borderColor: 'border-blue-200',
    textColor:   'text-blue-700',
    features:    ['Medicines', 'Vitamins', 'Hygiene', 'Baby Care'],
    deliveryTime:'15-25 min'
  },
  {
    id:          'courier',
    emoji:       '📦',
    label:       'Courier',
    description: 'Parcel & Documents',
    gradient:    'from-purple-400 to-violet-600',
    bgGradient:  'from-purple-50 to-violet-50',
    borderColor: 'border-purple-200',
    textColor:   'text-purple-700',
    features:    ['Documents', 'Packages', 'Gifts', 'Same-Day'],
    deliveryTime:'30-60 min'
  }
];

// ─── Category Card ────────────────────────────────────────────────────────────
function CategoryCard({ category, index }) {
  const router = useRouter();

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      whileHover={{ y: -6, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => router.push(`/stores?category=${category.id}`)}
      className={`
        relative cursor-pointer rounded-3xl p-6 border-2
        bg-gradient-to-br ${category.bgGradient} ${category.borderColor}
        shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden
        group
      `}
    >
      {/* Background decoration */}
      <div className={`
        absolute -right-6 -top-6 w-32 h-32
        bg-gradient-to-br ${category.gradient}
        rounded-full opacity-10 group-hover:opacity-20
        transition-opacity duration-300
      `} />
      <div className={`
        absolute -right-2 -bottom-8 w-20 h-20
        bg-gradient-to-br ${category.gradient}
        rounded-full opacity-5 group-hover:opacity-10
        transition-opacity duration-300
      `} />

      {/* Emoji */}
      <motion.div
        animate={{ rotate: [0, 5, -5, 0] }}
        transition={{ duration: 3, repeat: Infinity, delay: index * 0.5 }}
        className="text-5xl mb-4"
      >
        {category.emoji}
      </motion.div>

      {/* Title & Description */}
      <h3 className={`text-xl font-black ${category.textColor} mb-1`}>
        {category.label}
      </h3>
      <p className="text-gray-500 text-sm font-medium mb-4">
        {category.description}
      </p>

      {/* Feature tags */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {category.features.map((feat) => (
          <span
            key={feat}
            className={`
              text-xs font-bold px-2.5 py-1 rounded-full
              bg-white/70 ${category.textColor}
            `}
          >
            {feat}
          </span>
        ))}
      </div>

      {/* Delivery time + Arrow */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-base">⚡</span>
          <span className={`text-sm font-bold ${category.textColor}`}>
            {category.deliveryTime}
          </span>
        </div>
        <motion.div
          initial={{ x: 0 }}
          whileHover={{ x: 4 }}
          className={`
            w-8 h-8 rounded-full flex items-center justify-center
            bg-gradient-to-br ${category.gradient} text-white text-sm
          `}
        >
          →
        </motion.div>
      </div>
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function CategoryGrid({ title = 'What do you need?', showAll = true }) {
  const router = useRouter();

  return (
    <section className="py-16 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">

        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3">
            {title}
          </h2>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">
            From hot meals to cold medicines — we deliver everything you need
          </p>
        </motion.div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CATEGORIES.map((cat, i) => (
            <CategoryCard key={cat.id} category={cat} index={i} />
          ))}
        </div>

      </div>
    </section>
  );
}