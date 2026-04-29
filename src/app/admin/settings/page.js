'use client';

/**
 * Admin Settings Page
 */

import { useState, useEffect } from 'react';
import { Settings, Save } from 'lucide-react';
import Button from '../../../components/ui/Button.js';
import Input from '../../../components/ui/Input.js';
import toast from 'react-hot-toast';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    base_delivery_fee:        20,
    per_km_rate:              5,
    platform_fee:             5,
    food_commission:          20,
    grocery_commission:       15,
    pharmacy_commission:      12,
    courier_commission:       18,
    surge_multiplier:         1.5,
    max_delivery_radius_km:   10,
    rider_search_radius_km:   3,
    min_rider_score:          40,
    fraud_no_movement_minutes:5,
    otp_expiry_seconds:       60,
    max_otp_attempts:         3
  });

  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await new Promise(r => setTimeout(r, 800));
    toast.success('Settings saved successfully!');
    setSaving(false);
  };

  const SETTING_GROUPS = [
    {
      title: '🚴 Delivery Fees',
      keys: ['base_delivery_fee','per_km_rate','platform_fee','surge_multiplier','max_delivery_radius_km']
    },
    {
      title: '💰 Commission Rates (%)',
      keys: ['food_commission','grocery_commission','pharmacy_commission','courier_commission']
    },
    {
      title: '🏍️ Rider Settings',
      keys: ['rider_search_radius_km','min_rider_score','fraud_no_movement_minutes']
    },
    {
      title: '🔐 Auth Settings',
      keys: ['otp_expiry_seconds','max_otp_attempts']
    }
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <Settings size={24} className="text-indigo-500"/>
          Platform Settings
        </h1>
        <p className="text-sm text-gray-500">Configure global platform parameters</p>
      </div>

      {SETTING_GROUPS.map((group) => (
        <div key={group.title} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="font-black text-gray-900 mb-4">{group.title}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {group.keys.map(key => (
              <Input
                key={key}
                label={key.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}
                type="number"
                value={settings[key]}
                onChange={(e) => setSettings(prev => ({...prev,[key]:Number(e.target.value)}))}
              />
            ))}
          </div>
        </div>
      ))}

      <Button
        onClick={handleSave}
        loading={saving}
        icon={<Save size={18}/>}
        size="lg"
      >
        Save All Settings
      </Button>
    </div>
  );
}