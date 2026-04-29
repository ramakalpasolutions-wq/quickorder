/**
 * Auth Layout - Fixed import paths
 * (auth)/layout.js is 2 levels deep from src/ — uses ../../
 */

import Link from 'next/link';

export const metadata = {
  title:       'Login | QuickDrop',
  description: 'Login or register to QuickDrop'
};

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen flex">

      {/* Left: Brand Panel */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-2/5 bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-900 flex-col items-center justify-center p-12 relative overflow-hidden">

        {/* Background decoration */}
        <div
          className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px' }}
        />

        {/* Floating emojis */}
        {['🍔', '🛒', '💊', '📦', '🏍️', '⭐'].map((emoji, i) => (
          <div
            key={i}
            className="absolute text-3xl opacity-20 select-none"
            style={{
              left:      `${10 + i * 15}%`,
              top:       `${15 + (i % 3) * 25}%`,
              transform: `rotate(${-20 + i * 10}deg)`
            }}
          >
            {emoji}
          </div>
        ))}

        <div className="relative z-10 text-center">
          {/* Logo */}
          <Link href="/" className="inline-flex items-center gap-3 mb-10">
            <div className="w-14 h-14 bg-white/20 backdrop-blur-sm border border-white/30 rounded-2xl flex items-center justify-center">
              <span className="text-3xl">⚡</span>
            </div>
            <span className="text-3xl font-black text-white">
              Quick<span className="text-indigo-300">Drop</span>
            </span>
          </Link>

          <h2 className="text-3xl font-black text-white mb-4 leading-tight">
            Deliver Anything,<br />
            <span className="text-indigo-300">Anywhere</span>
          </h2>

          <p className="text-indigo-200 text-base leading-relaxed max-w-xs mx-auto mb-10">
            Food, groceries, medicines, and parcels — all at your doorstep in minutes
          </p>

          {['📍 Real-time GPS tracking', '⚡ Under 30 min delivery', '🔒 100% secure payments', '⭐ 4.8★ customer rating'].map((feat) => (
            <div key={feat} className="flex items-center gap-3 mb-3 text-indigo-100 text-sm font-medium">
              <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full flex-shrink-0" />
              {feat}
            </div>
          ))}
        </div>
      </div>

      {/* Right: Form Area */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-gray-50">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center gap-2 mb-8">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
              <span className="text-xl">⚡</span>
            </div>
            <span className="text-2xl font-black text-gray-900">
              Quick<span className="text-indigo-600">Drop</span>
            </span>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}