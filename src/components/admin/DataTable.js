'use client';

/**
 * Data Table Component
 * Reusable sortable table for admin listings
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { TableRowSkeleton } from '../ui/Skeleton.js';
import EmptyState from '../ui/EmptyState.js';

export default function DataTable({
  columns   = [], // [{ key, label, render, sortable, width }]
  data      = [],
  loading   = false,
  onRowClick,
  emptyMessage = 'No data found',
  emptyEmoji   = '📋',
  className    = '',
  stickyHeader = true
}) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');

  // ── Sort logic ────────────────────────────────────────────────────────────
  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortedData = sortKey ? [...data].sort((a, b) => {
    const aVal = a[sortKey];
    const bVal = b[sortKey];
    if (aVal === null || aVal === undefined) return 1;
    if (bVal === null || bVal === undefined) return -1;
    const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortDir === 'asc' ? cmp : -cmp;
  }) : data;

  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm
                     overflow-hidden ${className}`}>
      <div className="overflow-x-auto">
        <table className="w-full">
          {/* ── Header ── */}
          <thead className={`
            bg-gray-50 border-b border-gray-100
            ${stickyHeader ? 'sticky top-0 z-10' : ''}
          `}>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`
                    px-4 py-3.5 text-left text-xs font-black
                    text-gray-600 uppercase tracking-wider
                    whitespace-nowrap
                    ${col.sortable ? 'cursor-pointer select-none hover:bg-gray-100' : ''}
                    ${col.width   ? `w-${col.width}` : ''}
                  `}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <div className="flex items-center gap-1.5">
                    {col.label}
                    {col.sortable && (
                      <span className="text-gray-400">
                        {sortKey === col.key
                          ? sortDir === 'asc'
                            ? <ChevronUp size={14} />
                            : <ChevronDown size={14} />
                          : <ChevronsUpDown size={14} />
                        }
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          {/* ── Body ── */}
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRowSkeleton key={i} cols={columns.length} />
              ))
            ) : sortedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState
                    emoji={emptyEmoji}
                    title="No Data"
                    message={emptyMessage}
                    className="py-12"
                  />
                </td>
              </tr>
            ) : (
              sortedData.map((row, rowIdx) => (
                <motion.tr
                  key={row._id || rowIdx}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: rowIdx * 0.03 }}
                  onClick={() => onRowClick?.(row)}
                  className={`
                    transition-colors duration-150
                    ${onRowClick ? 'cursor-pointer hover:bg-indigo-50/40' : 'hover:bg-gray-50/60'}
                  `}
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3.5 whitespace-nowrap">
                      {col.render ? col.render(row[col.key], row) : (
                        <span className="text-sm text-gray-800 font-medium">
                          {row[col.key] ?? '—'}
                        </span>
                      )}
                    </td>
                  ))}
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}