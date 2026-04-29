'use client';

/**
 * Store Layout - Fixed hydration mismatch
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import StoreSidebar from '../../components/layout/StoreSidebar.js';
import { useAuth } from '../../hooks/useAuth.js';
import { PageLoader } from '../../components/ui/Loader.js';

export default function StoreLayout({ children }) {
  const { user, loading, isLoggedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!isLoggedIn) { router.push('/login?redirect=/store/dashboard'); return; }
      if (!['store_owner', 'super_admin'].includes(user?.role)) { router.push('/home'); }
    }
  }, [loading, isLoggedIn, user, router]);

  if (loading) return <PageLoader text="Loading store panel..." />;
  if (!isLoggedIn || !['store_owner', 'super_admin'].includes(user?.role)) return <PageLoader text="Redirecting..." />;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <StoreSidebar />
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="flex-1 min-w-0 ml-60"
      >
        <div className="p-4 sm:p-6 max-w-screen-xl mx-auto">
          {children}
        </div>
      </motion.main>
    </div>
  );
}