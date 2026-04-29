'use client';

/**
 * Address Card Component
 * Displays a saved address with selection and management options
 */

import { motion } from 'framer-motion';
import { MapPin, Home, Briefcase, MoreHorizontal, Check, Edit, Trash2 } from 'lucide-react';
import { useState } from 'react';

const LABEL_ICONS = {
  home:  <Home size={15} />,
  work:  <Briefcase size={15} />,
  other: <MapPin size={15} />
};

const LABEL_COLORS = {
  home:  'bg-indigo-100 text-indigo-700',
  work:  'bg-emerald-100 text-emerald-700',
  other: 'bg-amber-100 text-amber-700'
};

export default function AddressCard({
  address,
  selected   = false,
  onSelect,
  onEdit,
  onDelete,
  showActions = true
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <motion.div
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.99 }}
      onClick={onSelect}
      className={`
        relative p-4 rounded-2xl border-2 transition-all duration-200
        ${onSelect ? 'cursor-pointer' : ''}
        ${selected
          ? 'border-indigo-400 bg-indigo-50 shadow-md shadow-indigo-100'
          : 'border-gray-200 bg-white hover:border-gray-300'
        }
      `}
    >
      {/* ── Label badge ── */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`
            flex items-center gap-1.5 text-xs font-black px-2.5 py-1 rounded-full
            capitalize ${LABEL_COLORS[address.label] || LABEL_COLORS.other}
          `}>
            {LABEL_ICONS[address.label]}
            {address.label}
          </span>

          {address.isDefault && (
            <span className="text-xs font-black text-gray-500 bg-gray-100
                             px-2 py-0.5 rounded-full">
              Default
            </span>
          )}
        </div>

        {/* Selected check / Menu */}
        <div className="flex items-center gap-2">
          {selected && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-6 h-6 bg-indigo-600 rounded-full
                         flex items-center justify-center flex-shrink-0"
            >
              <Check size={14} className="text-white" />
            </motion.div>
          )}

          {showActions && (onEdit || onDelete) && (
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(!menuOpen);
                }}
                className="w-7 h-7 flex items-center justify-center
                           rounded-xl hover:bg-gray-100 transition-colors"
              >
                <MoreHorizontal size={16} className="text-gray-500" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full mt-1 bg-white
                                rounded-xl shadow-xl border border-gray-100
                                overflow-hidden z-10 w-36">
                  {onEdit && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(false);
                        onEdit(address);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5
                                 text-sm font-semibold text-gray-700
                                 hover:bg-gray-50 transition-colors"
                    >
                      <Edit size={14} /> Edit
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(false);
                        onDelete(address._id);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5
                                 text-sm font-semibold text-red-600
                                 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Address text ── */}
      <div className="mt-3">
        <div className="flex items-start gap-2">
          <MapPin size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-bold text-gray-900 leading-snug">
              {address.fullAddress}
            </p>
            {address.landmark && (
              <p className="text-xs text-gray-500 mt-0.5">
                📍 {address.landmark}
              </p>
            )}
            <p className="text-xs text-gray-400 mt-1">
              {[address.city, address.state, address.pincode]
                .filter(Boolean).join(', ')}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}