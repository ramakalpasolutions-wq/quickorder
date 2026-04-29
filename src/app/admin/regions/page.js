'use client';

/**
 * Admin Regions Page
 */

import { useState, useEffect } from 'react';
import { MapPin, Plus } from 'lucide-react';
import { regionsAPI } from '../../../lib/api.js';
import DataTable from '../../../components/admin/DataTable.js';
import Button from '../../../components/ui/Button.js';
import { timeAgo } from '../../../lib/helpers.js';

export default function AdminRegionsPage() {
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        const r = await regionsAPI.getAll();
        if (r.ok) setRegions(r.data?.regions || []);
      } finally { setLoading(false); }
    };
    fetch();
  }, []);

  const columns = [
    { key:'name',  label:'Region', render:(v,row) => (
      <div>
        <p className="font-bold text-sm">{v}</p>
        <p className="text-xs text-gray-500">{row.city}, {row.state}</p>
      </div>
    )},
    { key:'zone',         label:'Zone',     render:(v) => <span className="text-sm capitalize">{v}</span> },
    { key:'managerId',    label:'Manager',  render:(v) => <span className="text-sm">{v?.name || '—'}</span> },
    { key:'totalStores',  label:'Stores',   render:(v) => <span className="font-bold">{v||0}</span> },
    { key:'totalRiders',  label:'Riders',   render:(v) => <span className="font-bold">{v||0}</span> },
    { key:'radiusKm',     label:'Radius',   render:(v) => <span className="text-sm">{v}km</span> },
    { key:'isActive',     label:'Status',   render:(v) => (
      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
        v ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
      }`}>{v ? '✅ Active' : '❌ Inactive'}</span>
    )}
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
            <MapPin size={24} className="text-indigo-500" />
            Regions
          </h1>
          <p className="text-sm text-gray-500">{regions.length} regions configured</p>
        </div>
        <Button icon={<Plus size={16}/>} size="sm">Add Region</Button>
      </div>
      <DataTable columns={columns} data={regions} loading={loading} emptyMessage="No regions found" emptyEmoji="🗺️"/>
    </div>
  );
}