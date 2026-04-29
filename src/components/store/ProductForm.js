'use client';

/**
 * Product Form Component
 * Fixed: duplicate emoji key error — use index as key, removed duplicate 🥛
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import Modal from '../ui/Modal.js';
import Button from '../ui/Button.js';
import Input, { Textarea } from '../ui/Input.js';
import { productsAPI } from '../../lib/api.js';
import toast from 'react-hot-toast';

// ─── Emoji Options (no duplicates) ───────────────────────────────────────────
const EMOJI_OPTIONS = [
  '🍔', '🍕', '🍜', '🍛', '🥗', '🍰', '🥤', '🍞',
  '🥚', '🧈', '🌾', '💊', '🧴', '🧼', '😷', '📦',
  '🎁', '🍎', '🥬', '🍅', '🧀', '🥛', '🛒', '🍗',
  '🍟', '🍣', '🥘', '🍱', '🫓', '🍚', '🥣', '🍊',
  '🍋', '🍇', '🥝', '🌽', '🥕', '🫑', '🧅', '🧄'
];

export default function ProductForm({ isOpen, onClose, product, storeId, onSaved }) {
  const isEdit = !!product;

  const [form, setForm] = useState({
    name:          product?.name          || '',
    description:   product?.description   || '',
    category:      product?.category      || '',
    price:         product?.price         || '',
    mrp:           product?.mrp           || '',
    weightKg:      product?.weightKg      || '0.5',
    stockQty:      product?.stockQty      || '0',
    minStockAlert: product?.minStockAlert || '5',
    isVeg:         product?.isVeg         ?? true,
    isAvailable:   product?.isAvailable   ?? true,
    imageEmoji:    product?.imageEmoji    || '📦'
  });

  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm(prev => ({ ...prev, [field]: val }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim())     errs.name     = 'Product name is required';
    if (!form.category.trim()) errs.category = 'Category is required';
    if (!form.price || isNaN(form.price) || Number(form.price) < 0)
      errs.price = 'Valid price is required';
    if (!form.weightKg || isNaN(form.weightKg) || Number(form.weightKg) <= 0)
      errs.weightKg = 'Valid weight is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    try {
      setLoading(true);

      const payload = {
        ...form,
        storeId,
        price:         Number(form.price),
        mrp:           form.mrp ? Number(form.mrp) : undefined,
        weightKg:      Number(form.weightKg),
        stockQty:      Number(form.stockQty),
        minStockAlert: Number(form.minStockAlert)
      };

      const result = isEdit
        ? await productsAPI.update(product._id, payload)
        : await productsAPI.create(payload);

      if (result.ok) {
        toast.success(isEdit ? 'Product updated!' : 'Product added!');
        onSaved?.(result.data);
        onClose();
      } else {
        toast.error(result.message || 'Failed to save product');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Product' : 'Add New Product'}
      size="lg"
      footer={
        <div className="flex gap-3">
          <Button variant="ghost" onClick={onClose} fullWidth>Cancel</Button>
          <Button onClick={handleSubmit} loading={loading} fullWidth>
            {isEdit ? 'Save Changes' : 'Add Product'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">

        {/* ── Emoji picker ── */}
        <div>
          <p className="text-sm font-bold text-gray-700 mb-2">Product Emoji</p>
          <div className="flex flex-wrap gap-2">
            {EMOJI_OPTIONS.map((emoji, index) => (
              // ✅ Use index in key to guarantee uniqueness even if emoji repeats
              <button
                key={`emoji-${index}-${emoji}`}
                type="button"
                onClick={() => setForm(prev => ({ ...prev, imageEmoji: emoji }))}
                className={`w-10 h-10 text-xl rounded-xl transition-all duration-200 ${
                  form.imageEmoji === emoji
                    ? 'bg-indigo-100 ring-2 ring-indigo-400 scale-110'
                    : 'bg-gray-100 hover:bg-gray-200'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        {/* ── Name + Category ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Product Name"
            value={form.name}
            onChange={handleChange('name')}
            placeholder="e.g. Classic Burger"
            error={errors.name}
            required
          />
          <Input
            label="Category"
            value={form.category}
            onChange={handleChange('category')}
            placeholder="e.g. burgers"
            error={errors.category}
            required
          />
        </div>

        {/* ── Description ── */}
        <Textarea
          label="Description"
          value={form.description}
          onChange={handleChange('description')}
          placeholder="Describe the product..."
          rows={2}
          maxLength={300}
        />

        {/* ── Price + MRP ── */}
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Selling Price (₹)"
            type="number"
            value={form.price}
            onChange={handleChange('price')}
            placeholder="149"
            prefix="₹"
            error={errors.price}
            required
          />
          <Input
            label="MRP (₹) — Optional"
            type="number"
            value={form.mrp}
            onChange={handleChange('mrp')}
            placeholder="199"
            prefix="₹"
          />
        </div>

        {/* ── Weight + Stock ── */}
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Weight (kg)"
            type="number"
            value={form.weightKg}
            onChange={handleChange('weightKg')}
            placeholder="0.5"
            suffix="kg"
            error={errors.weightKg}
            required
          />
          <Input
            label="Stock Quantity"
            type="number"
            value={form.stockQty}
            onChange={handleChange('stockQty')}
            placeholder="100"
          />
        </div>

        {/* ── Min Stock Alert ── */}
        <Input
          label="Low Stock Alert Threshold"
          type="number"
          value={form.minStockAlert}
          onChange={handleChange('minStockAlert')}
          placeholder="5"
          hint="You'll be alerted when stock falls below this number"
        />

        {/* ── Toggles ── */}
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.isVeg}
              onChange={handleChange('isVeg')}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-sm font-bold text-gray-700">🌿 Vegetarian</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.isAvailable}
              onChange={handleChange('isAvailable')}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm font-bold text-gray-700">✅ Available for sale</span>
          </label>
        </div>

      </div>
    </Modal>
  );
}