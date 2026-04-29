'use client';

/**
 * Rider Profile Page
 */

import { useAuth } from '../../../hooks/useAuth.js';
import { useRider } from '../../../hooks/useRider.js';
import Avatar from '../../../components/ui/Avatar.js';
import { getRiderTier } from '../../../lib/riderScoring.js';
import ProgressBar from '../../../components/ui/ProgressBar.js';
import Button from '../../../components/ui/Button.js';
import { LogOut } from 'lucide-react';
import { formatPrice } from '../../../lib/helpers.js';

export default function RiderProfilePage() {
  const { user, logout } = useAuth();
  const { riderData } = useRider();
  const tier = riderData ? getRiderTier(riderData.score || 0) : null;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black text-gray-900">My Profile</h1>

      {/* Profile card */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700
                      rounded-3xl p-6 text-white">
        <div className="flex items-center gap-4 mb-5">
          <Avatar name={user?.name || 'Rider'} size="lg" border />
          <div>
            <h2 className="text-xl font-black">{user?.name}</h2>
            <p className="text-emerald-200 text-sm">+91 {user?.phone}</p>
            {tier && <p className="text-sm font-bold mt-1">{tier.label}</p>}
          </div>
        </div>

        {/* Score */}
        <div className="mb-2">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-emerald-100">Performance Score</span>
            <span className="font-black">{riderData?.score || 0}/100</span>
          </div>
          <ProgressBar progress={riderData?.score || 0} color="emerald" size="md" />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        {[
          { label:'Total Deliveries', value: riderData?.totalDeliveries || 0 },
          { label:'Total Earnings',   value: formatPrice(riderData?.totalEarnings || 0) },
          { label:'Acceptance Rate',  value: `${riderData?.acceptanceRate || 0}%` },
          { label:'Avg Rating',       value: `${riderData?.avgRating?.toFixed(1) || '—'}⭐` }
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm text-center">
            <p className="text-lg font-black text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Vehicle info */}
      {riderData && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="font-black text-gray-900 mb-3">Vehicle Details</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Type</span>
              <span className="font-bold capitalize">
                {riderData.vehicleType?.replace('_',' ')}
              </span>
            </div>
            {riderData.vehicleNumber && (
              <div className="flex justify-between">
                <span className="text-gray-500">Number</span>
                <span className="font-bold">{riderData.vehicleNumber}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-500">KYC Status</span>
              <span className={`font-bold ${riderData.isKycVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                {riderData.isKycVerified ? '✅ Verified' : '⏳ Pending'}
              </span>
            </div>
          </div>
        </div>
      )}

      <Button variant="danger" fullWidth onClick={logout} icon={<LogOut size={18}/>}>
        Logout
      </Button>
    </div>
  );
}