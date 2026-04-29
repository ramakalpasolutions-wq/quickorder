'use client';

/**
 * Store Products Page
 * Manage all products with add/edit/toggle availability
 */

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Package } from 'lucide-react';
import { productsAPI, storesAPI } from '../../../lib/api.js';
import ProductForm from '../../../components/store/ProductForm.js';
import Switch from '../../../components/ui/Switch.js';
import Button from '../../../components/ui/Button.js';
import { ProductCardSkeleton } from '../../../components/ui/Skeleton.js';
import EmptyState from '../../../components/ui/EmptyState.js';
import { formatPrice } from '../../../lib/helpers.js';
import toast from 'react-hot-toast';

export default function StoreProductsPage() {
  const [products,  setProducts]  = useState([]);
  const [storeId,   setStoreId]   = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [category,  setCategory]  = useState('');
  const [showForm,  setShowForm]  = useState(false);
  const [editing,   setEditing]   = useState(null);
  const [categories,setCategories]= useState([]);

  // ── Get store ID first ────────────────────────────────────────────────────
  useEffect(() => {
    const getStore = async () => {
      const r = await storesAPI.getAll({ limit: 1 });
      if (r.ok && r.data?.stores?.length > 0) {
        setStoreId(r.data.stores[0]._id);
      }
    };
    getStore();
  }, []);

  // ── Fetch products ────────────────────────────────────────────────────────
  const fetchProducts = useCallback(async () => {
    if (!storeId) return;
    try {
      setLoading(true);
      const params = {};
      if (search)   params.search   = search;
      if (category) params.category = category;

      const result = await storesAPI.getProducts(storeId, params);
      if (result.ok && result.data) {
        const prods = result.data.products || [];
        setProducts(prods);
        const cats = [...new Set(prods.map(p => p.category))];
        setCategories(cats);
      }
    } catch {}
    finally { setLoading(false); }
  }, [storeId, search, category]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // ── Toggle availability ───────────────────────────────────────────────────
  const toggleAvailability = async (productId, isAvailable) => {
    try {
      const result = await productsAPI.update(productId, { isAvailable });
      if (result.ok) {
        setProducts(prev => prev.map(p =>
          p._id === productId ? { ...p, isAvailable } : p
        ));
        toast.success(isAvailable ? 'Product marked available' : 'Product marked unavailable');
      }
    } catch {
      toast.error('Failed to update product');
    }
  };

  // ── Delete product ────────────────────────────────────────────────────────
  const deleteProduct = async (productId) => {
    if (!window.confirm('Remove this product?')) return;
    try {
      await productsAPI.delete(productId);
      setProducts(prev => prev.filter(p => p._id !== productId));
      toast.success('Product removed');
    } catch {
      toast.error('Failed to remove');
    }
  };

  const filteredProducts = products.filter(p => {
    const matchSearch   = !search  || p.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !category || p.category === category;
    return matchSearch && matchCategory;
  });

  // ── Group products by category ────────────────────────────────────────────
  const grouped = filteredProducts.reduce((acc, p) => {
    if (!acc[p.category]) acc[p.category] = [];
    acc[p.category].push(p);
    return acc;
  }, {});

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Products</h1>
          <p className="text-sm text-gray-500">{products.length} total products</p>
        </div>
        <Button
          onClick={() => { setEditing(null); setShowForm(true); }}
          icon={<Plus size={18} />}
          size="md"
        >
          Add Product
        </Button>
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200
                       rounded-xl text-sm focus:outline-none focus:border-indigo-400"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl
                     text-sm font-semibold focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* ── Products grouped by category ── */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <EmptyState
          emoji="📦"
          title="No Products Yet"
          message="Add your first product to start receiving orders."
          actionLabel="Add Product"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([cat, catProducts]) => (
            <div key={cat}>
              <h3 className="text-sm font-black text-gray-600 uppercase
                             tracking-wider mb-3 flex items-center gap-2">
                <Package size={14} />
                {cat} ({catProducts.length})
              </h3>
              <div className="space-y-3">
                {catProducts.map((product) => (
                  <motion.div
                    key={product._id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`
                      bg-white rounded-2xl border border-gray-100 p-4
                      flex items-center gap-4 shadow-sm
                      ${!product.isAvailable ? 'opacity-60' : ''}
                    `}
                  >
                    {/* Emoji */}
                    <div className="w-14 h-14 bg-gray-50 rounded-xl
                                    flex items-center justify-center text-3xl
                                    border border-gray-100 flex-shrink-0">
                      {product.imageEmoji || '📦'}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-black text-gray-900 truncate">
                          {product.name}
                        </p>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {/* Veg indicator */}
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            product.isVeg
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {product.isVeg ? '🌿 Veg' : '🍖 Non-veg'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 mt-1">
                        <span className="font-black text-indigo-600">
                          {formatPrice(product.price)}
                        </span>
                        {product.mrp && product.mrp > product.price && (
                          <span className="text-xs text-gray-400 line-through">
                            {formatPrice(product.mrp)}
                          </span>
                        )}
                        <span className="text-xs text-gray-400">
                          {product.weightKg}kg
                        </span>
                        <span className="text-xs text-gray-400">
                          Stock: {product.stockQty}
                        </span>
                        {product.stockQty <= product.minStockAlert && (
                          <span className="text-xs font-bold text-amber-600">
                            ⚠️ Low
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3 flex-shrink-0">
                      {/* Availability toggle */}
                      <Switch
                        checked={product.isAvailable}
                        onChange={(val) => toggleAvailability(product._id, val)}
                        color="emerald"
                        size="sm"
                      />

                      {/* Edit */}
                      <button
                        onClick={() => { setEditing(product); setShowForm(true); }}
                        className="text-xs font-bold text-indigo-600
                                   hover:text-indigo-800 px-2 py-1
                                   rounded-lg hover:bg-indigo-50 transition-colors"
                      >
                        Edit
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => deleteProduct(product._id)}
                        className="text-xs font-bold text-red-500
                                   hover:text-red-700 px-2 py-1
                                   rounded-lg hover:bg-red-50 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Product Form Modal ── */}
      <ProductForm
        isOpen={showForm}
        onClose={() => { setShowForm(false); setEditing(null); }}
        product={editing}
        storeId={storeId}
        onSaved={(saved) => {
          if (editing) {
            setProducts(prev => prev.map(p => p._id === saved._id ? saved : p));
          } else {
            setProducts(prev => [saved, ...prev]);
          }
          setShowForm(false);
          setEditing(null);
        }}
      />
    </div>
  );
}