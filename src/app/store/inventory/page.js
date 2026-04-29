'use client';

/**
 * Store Inventory Page
 * Stock management with bulk updates
 */

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Archive, AlertTriangle } from 'lucide-react';
import { storesAPI, productsAPI } from '../../../lib/api.js';
import { ProductCardSkeleton } from '../../../components/ui/Skeleton.js';
import Button from '../../../components/ui/Button.js';
import toast from 'react-hot-toast';

export default function StoreInventoryPage() {
  const [storeId,  setStoreId]  = useState(null);
  const [products, setProducts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(null);

  useEffect(() => {
    const getStore = async () => {
      const r = await storesAPI.getAll({ limit: 1 });
      if (r.ok && r.data?.stores?.[0]) setStoreId(r.data.stores[0]._id);
    };
    getStore();
  }, []);

  const fetchProducts = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    const r = await storesAPI.getProducts(storeId);
    if (r.ok) setProducts(r.data?.products || []);
    setLoading(false);
  }, [storeId]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // ── Update stock ──────────────────────────────────────────────────────────
  const updateStock = async (productId, stockQty) => {
    try {
      setSaving(productId);
      const r = await productsAPI.update(productId, { stockQty: Number(stockQty) });
      if (r.ok) {
        setProducts(prev => prev.map(p =>
          p._id === productId ? { ...p, stockQty: Number(stockQty) } : p
        ));
        toast.success('Stock updated');
      }
    } catch {
      toast.error('Failed to update stock');
    } finally {
      setSaving(null);
    }
  };

  const lowStockProducts = products.filter(p => p.stockQty <= p.minStockAlert);
  const outOfStock       = products.filter(p => p.stockQty === 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <Archive size={24} className="text-indigo-500" />
          Inventory Management
        </h1>
        <p className="text-sm text-gray-500">{products.length} products total</p>
      </div>

      {/* Alert summary */}
      {(outOfStock.length > 0 || lowStockProducts.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {outOfStock.length > 0 && (
            <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle size={16} className="text-red-600" />
                <p className="font-black text-red-800">{outOfStock.length} Out of Stock</p>
              </div>
              {outOfStock.slice(0,3).map(p => (
                <p key={p._id} className="text-xs text-red-700 font-medium">
                  • {p.imageEmoji} {p.name}
                </p>
              ))}
            </div>
          )}
          {lowStockProducts.length > 0 && (
            <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle size={16} className="text-amber-600" />
                <p className="font-black text-amber-800">{lowStockProducts.length} Low Stock</p>
              </div>
              {lowStockProducts.slice(0,3).map(p => (
                <p key={p._id} className="text-xs text-amber-700 font-medium">
                  • {p.imageEmoji} {p.name} ({p.stockQty} left)
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Products stock table */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({length:5}).map((_,i) => <ProductCardSkeleton key={i}/>)}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-black text-gray-600 uppercase">Product</th>
                <th className="px-4 py-3 text-left text-xs font-black text-gray-600 uppercase">Category</th>
                <th className="px-4 py-3 text-left text-xs font-black text-gray-600 uppercase">Stock</th>
                <th className="px-4 py-3 text-left text-xs font-black text-gray-600 uppercase">Min Alert</th>
                <th className="px-4 py-3 text-left text-xs font-black text-gray-600 uppercase">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map((p) => (
                <StockRow
                  key={p._id}
                  product={p}
                  onUpdate={updateStock}
                  saving={saving === p._id}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StockRow({ product, onUpdate, saving }) {
  const [qty, setQty] = useState(product.stockQty);
  const isLow = qty <= product.minStockAlert;

  return (
    <tr className={isLow ? 'bg-amber-50/30' : 'hover:bg-gray-50/50'}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{product.imageEmoji}</span>
          <p className="font-bold text-sm text-gray-900 line-clamp-1">{product.name}</p>
        </div>
      </td>
      <td className="px-4 py-3">
        <span className="text-xs capitalize text-gray-500">{product.category}</span>
      </td>
      <td className="px-4 py-3">
        <span className={`font-black text-sm ${
          qty === 0      ? 'text-red-600'   :
          isLow          ? 'text-amber-600' : 'text-emerald-600'
        }`}>
          {qty === 0 ? '❌ Out' : isLow ? `⚠️ ${qty}` : qty}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className="text-xs text-gray-400">{product.minStockAlert}</span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            min={0}
            className="w-20 px-2 py-1 border border-gray-200 rounded-lg
                       text-sm focus:outline-none focus:border-indigo-400"
          />
          <Button
            size="xs"
            variant="secondary"
            onClick={() => onUpdate(product._id, qty)}
            loading={saving}
          >
            Save
          </Button>
        </div>
      </td>
    </tr>
  );
}