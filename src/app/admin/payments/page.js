'use client';

/**
 * Admin Payments Page
 */

import { useState } from 'react';
import { CreditCard } from 'lucide-react';
import StatsCard from '../../../components/admin/StatsCard.js';

export default function AdminPaymentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <CreditCard size={24} className="text-indigo-500"/>
          Payments & Settlements
        </h1>
        <p className="text-sm text-gray-500">Financial overview and settlements</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatsCard title="Today Revenue"    value={48520} format="currency" color="emerald"/>
        <StatsCard title="Pending Settle"   value={6}                       color="amber"/>
        <StatsCard title="Total Refunds"    value={1240}  format="currency" color="red"/>
        <StatsCard title="Platform Fees"    value={2426}  format="currency" color="indigo"/>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center shadow-sm">
        <CreditCard size={48} className="mx-auto text-gray-200 mb-4"/>
        <p className="text-gray-500 font-medium">Detailed payment analytics coming soon.</p>
        <p className="text-sm text-gray-400 mt-1">Configure Razorpay to see live data.</p>
      </div>
    </div>
  );
}