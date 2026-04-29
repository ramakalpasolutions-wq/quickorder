'use client';

/**
 * Rating Modal Component
 * Allows customers to rate store and rider after delivery
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import Modal from '../ui/Modal.js';
import Button from '../ui/Button.js';
import { ordersAPI } from '../../lib/api.js';
import toast from 'react-hot-toast';

// ─── Star Rating Input ────────────────────────────────────────────────────────
function StarInput({ value, onChange, label }) {
  const [hovered, setHovered] = useState(0);

  return (
    <div>
      <p className="text-sm font-bold text-gray-700 mb-2">{label}</p>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <motion.button
            key={star}
            type="button"
            whileHover={{ scale: 1.2 }}
            whileTap={{ scale: 0.9 }}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => onChange(star)}
            className="p-1 focus:outline-none"
          >
            <Star
              size={28}
              className={`transition-all duration-150 ${
                star <= (hovered || value)
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-gray-300'
              }`}
            />
          </motion.button>
        ))}
      </div>
      {value > 0 && (
        <p className="text-xs text-amber-600 font-bold mt-1">
          {['', 'Terrible 😞', 'Bad 😕', 'Okay 😐', 'Good 😊', 'Excellent 🤩'][value]}
        </p>
      )}
    </div>
  );
}

// ─── Main Rating Modal ────────────────────────────────────────────────────────
export default function RatingModal({ isOpen, onClose, order, onRated }) {
  const [storeRating, setStoreRating] = useState(0);
  const [riderRating, setRiderRating] = useState(0);
  const [storeReview, setStoreReview] = useState('');
  const [riderReview, setRiderReview] = useState('');
  const [loading,     setLoading]     = useState(false);

  const handleSubmit = async () => {
    if (storeRating === 0) {
      toast.error('Please rate the store');
      return;
    }

    try {
      setLoading(true);

      const result = await ordersAPI.rate(order._id, {
        storeRating,
        riderRating: order.riderId ? riderRating : undefined,
        storeReview: storeReview.trim() || undefined,
        riderReview: riderReview.trim() || undefined
      });

      if (result.ok) {
        toast.success('Thank you for your rating! ⭐');
        if (onRated) onRated();
        onClose();
      } else {
        toast.error(result.message || 'Failed to submit rating');
      }
    } catch (err) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rate Your Order"
      size="sm"
      footer={
        <div className="flex gap-3">
          <Button variant="ghost" onClick={onClose} fullWidth>
            Skip
          </Button>
          <Button
            onClick={handleSubmit}
            loading={loading}
            fullWidth
            disabled={storeRating === 0}
          >
            Submit Rating
          </Button>
        </div>
      }
    >
      <div className="space-y-6 py-2">
        {/* Order info */}
        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl">
          <span className="text-3xl">🍔</span>
          <div>
            <p className="font-black text-gray-900 text-sm">
              {order?.storeId?.name || 'Your Order'}
            </p>
            <p className="text-xs text-gray-500">
              Order #{order?.orderNumber}
            </p>
          </div>
        </div>

        {/* Store rating */}
        <div className="space-y-3">
          <StarInput
            value={storeRating}
            onChange={setStoreRating}
            label="How was the food/product quality?"
          />
          {storeRating > 0 && (
            <motion.textarea
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              value={storeReview}
              onChange={(e) => setStoreReview(e.target.value)}
              placeholder="Tell us about the food quality, packaging... (optional)"
              className="w-full px-3 py-2.5 text-sm border-2 border-gray-200
                         rounded-xl resize-none focus:outline-none
                         focus:border-indigo-400 transition-colors"
              rows={3}
              maxLength={300}
            />
          )}
        </div>

        {/* Rider rating (only if order had a rider) */}
        {order?.riderId && (
          <div className="space-y-3 pt-4 border-t border-gray-100">
            <StarInput
              value={riderRating}
              onChange={setRiderRating}
              label="How was the delivery experience?"
            />
            {riderRating > 0 && (
              <motion.textarea
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                value={riderReview}
                onChange={(e) => setRiderReview(e.target.value)}
                placeholder="Tell us about the delivery... (optional)"
                className="w-full px-3 py-2.5 text-sm border-2 border-gray-200
                           rounded-xl resize-none focus:outline-none
                           focus:border-indigo-400 transition-colors"
                rows={2}
                maxLength={200}
              />
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}