'use client';

/**
 * Store Settings Page
 */

import { useState, useEffect } from 'react';
import { Settings } from 'lucide-react';
import { storesAPI } from '../../../lib/api.js';
import Button from '../../../components/ui/Button.js';
import Input from '../../../components/ui/Input.js';
import { Textarea } from '../../../components/ui/Input.js';
import toast from 'react-hot-toast';

export default function StoreSettingsPage() {
  const [store,   setStore]   = useState(null);
  const [saving,  setSaving]  = useState(false);
  const [loading, setLoading] = useState(true);
  const [form,    setForm]    = useState({
    name:'', description:'', phone:'', email:'',
    deliveryFee:25, minOrderAmount:0, avgPrepTime:20,
    openingTime:'08:00', closingTime:'22:00'
  });

  useEffect(() => {
    const getStore = async () => {
      const r = await storesAPI.getAll({ limit: 1 });
      if (r.ok && r.data?.stores?.[0]) {
        const s = r.data.stores[0];
        setStore(s);
        setForm({
          name:         s.name         || '',
          description:  s.description  || '',
          phone:        s.phone        || '',
          email:        s.email        || '',
          deliveryFee:  s.deliveryFee  || 25,
          minOrderAmount:s.minOrderAmount||0,
          avgPrepTime:  s.avgPrepTime  || 20,
          openingTime:  s.workingHours?.opening || '08:00',
          closingTime:  s.workingHours?.closing || '22:00'
        });
      }
      setLoading(false);
    };
    getStore();
  }, []);

  const handleSave = async () => {
    if (!store?._id) return;
    try {
      setSaving(true);
      const payload = {
        name:         form.name,
        description:  form.description,
        phone:        form.phone,
        email:        form.email,
        deliveryFee:  Number(form.deliveryFee),
        minOrderAmount:Number(form.minOrderAmount),
        avgPrepTime:  Number(form.avgPrepTime),
        workingHours: { opening: form.openingTime, closing: form.closingTime }
      };
      const r = await storesAPI.update(store._id, payload);
      if (r.ok) toast.success('Store settings saved!');
      else toast.error(r.message || 'Failed to save');
    } catch { toast.error('Something went wrong'); }
    finally { setSaving(false); }
  };

  const set = (field) => (e) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }));

  if (loading) return <div className="animate-pulse h-96 bg-gray-100 rounded-2xl" />;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <Settings size={24} className="text-indigo-500"/>
          Store Settings
        </h1>
        <p className="text-sm text-gray-500">Manage your store configuration</p>
      </div>

      {/* Basic info */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4">
        <h2 className="font-black text-gray-900">Basic Information</h2>
        <Input label="Store Name"    value={form.name}        onChange={set('name')}        required/>
        <Textarea label="Description" value={form.description} onChange={set('description')} rows={3} maxLength={300}/>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Phone"  value={form.phone}  onChange={set('phone')}  prefix="+91"/>
          <Input label="Email"  type="email" value={form.email}  onChange={set('email')}/>
        </div>
      </div>

      {/* Delivery settings */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4">
        <h2 className="font-black text-gray-900">Delivery Settings</h2>
        <div className="grid grid-cols-3 gap-4">
          <Input label="Delivery Fee (₹)" type="number" value={form.deliveryFee}   onChange={set('deliveryFee')}  prefix="₹"/>
          <Input label="Min Order (₹)"    type="number" value={form.minOrderAmount} onChange={set('minOrderAmount')} prefix="₹"/>
          <Input label="Prep Time (min)"  type="number" value={form.avgPrepTime}   onChange={set('avgPrepTime')}  suffix="min"/>
        </div>
      </div>

      {/* Working hours */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4">
        <h2 className="font-black text-gray-900">Working Hours</h2>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Opening Time" type="time" value={form.openingTime} onChange={set('openingTime')}/>
          <Input label="Closing Time" type="time" value={form.closingTime} onChange={set('closingTime')}/>
        </div>
      </div>

      <Button onClick={handleSave} loading={saving} size="lg" fullWidth>
        Save Settings
      </Button>
    </div>
  );
}