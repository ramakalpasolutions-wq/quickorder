'use client';

/**
 * Inventory Alert Component
 * Shows low stock warnings for store products
 */

import { motion } from 'framer-motion';
import { AlertTriangle, Package } from 'lucide-react';
import Link from 'next/link';

export default function InventoryAlert({ products = [], storeId }) {
  const lowStock = products.filter(p => p.stockQty <= p.minStockAlert && p.stockQty > 0);
  const outStock = products.filter(p => p.stockQty === 0);

  if (lowStock.length === 0 && outStock.length === 0) return null;

  return (
    <div className="space-y-3">
      {/* Out of stock */}
      {outStock.length > 0 && (
        <div className="p-4 bg-red-50 border-2 border-red-200 rounded-2xl">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-red-600" />
            <p className="text-sm font-black text-red-800">
              {outStock.length} item{outStock.length > 1 ? 's' : ''} out of stock
            </p>
          </div>
          <div className="space-y-2">
            {outStock.slice(0, 3).map((p) => (
              <div key={p._id} className="flex items-center justify-between">
                <span className="text-sm font-semibold text-red-700">
                  {p.imageEmoji} {p.name}
                </span>
                <span className="text-xs font-black text-red-600 bg-red-100
                                 px-2 py-0.5 rounded-full">
                  OUT OF STOCK
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Low stock */}
      {lowStock.length > 0 && (
        <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-2xl">
          <div className="flex items-center gap-2 mb-3">
            <Package size={16} className="text-amber-600" />
            <p className="text-sm font-black text-amber-800">
              {lowStock.length} item{lowStock.length > 1 ? 's' : ''} running low
            </p>
          </div>
          <div className="space-y-2">
            {lowStock.slice(0, 3).map((p) => (
              <div key={p._id} className="flex items-center justify-between">
                <span className="text-sm font-semibold text-amber-700">
                  {p.imageEmoji} {p.name}
                </span>
                <span className="text-xs font-black text-amber-600 bg-amber-100
                                 px-2 py-0.5 rounded-full">
                  {p.stockQty} left
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Link href="/inventory"
            className="block text-center text-xs font-bold text-indigo-600
                       hover:text-indigo-800 transition-colors">
        Manage Inventory →
      </Link>
    </div>
  );
}