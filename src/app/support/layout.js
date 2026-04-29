'use client';

/**
 * Support Layout - Fixed hydration mismatch
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import SupportSidebar from '../../components/layout/SupportSidebar.js';
import { useAuth } from '../../hooks/useAuth.js';
import { PageLoader } from '../../components/ui/Loader.js';

const SUPPORT_ROLES = ['support_agent', 'super_admin', 'national_head'];

export default function SupportLayout({ children }) {
  const { user, loading, isLoggedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!isLoggedIn) { router.push('/login?redirect=/support/dashboard'); return; }
      if (!SUPPORT_ROLES.includes(user?.role)) { router.push('/home'); }
    }
  }, [loading, isLoggedIn, user, router]);

  if (loading) return <PageLoader text="Loading support panel..." />;
  if (!isLoggedIn || !SUPPORT_ROLES.includes(user?.role)) return <PageLoader text="Redirecting..." />;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <SupportSidebar />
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