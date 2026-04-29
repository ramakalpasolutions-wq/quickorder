'use client';

/**
 * Admin Layout - Fixed hydration mismatch
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import AdminSidebar from '../../components/layout/AdminSidebar.js';
import { useAuth } from '../../hooks/useAuth.js';
import { PageLoader } from '../../components/ui/Loader.js';

const ADMIN_ROLES = ['super_admin', 'national_head', 'zonal_head', 'regional_manager', 'area_manager'];

export default function AdminLayout({ children }) {
  const { user, loading, isLoggedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!isLoggedIn) { router.push('/login?redirect=/admin/dashboard'); return; }
      if (!ADMIN_ROLES.includes(user?.role)) { router.push('/home'); }
    }
  }, [loading, isLoggedIn, user, router]);

  if (loading) return <PageLoader text="Loading admin panel..." />;
  if (!isLoggedIn || !ADMIN_ROLES.includes(user?.role)) return <PageLoader text="Redirecting..." />;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <AdminSidebar />
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="flex-1 min-w-0 ml-[72px] lg:ml-60 transition-all duration-300"
      >
        <div className="p-4 sm:p-6 max-w-screen-2xl mx-auto">
          {children}
        </div>
      </motion.main>
    </div>
  );
}