'use client';

/**
 * Customer Layout - Fixed hydration mismatch
 * Removed template literal newlines from className strings
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Navbar from '../../components/layout/Navbar.js';
import MobileNav from '../../components/layout/MobileNav.js';
import { useAuth } from '../../hooks/useAuth.js';
import { PageLoader } from '../../components/ui/Loader.js';

export default function CustomerLayout({ children }) {
  const { user, loading, isLoggedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isLoggedIn) {
      router.push('/login?redirect=' + window.location.pathname);
    }
  }, [loading, isLoggedIn, router]);

  if (loading)     return <PageLoader text="Loading QuickDrop..." />;
  if (!isLoggedIn) return <PageLoader text="Redirecting..." />;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <motion.main
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="pb-20 sm:pb-6"
      >
        {children}
      </motion.main>
      <MobileNav />
    </div>
  );
}