'use client';

/**
 * Input Component
 * Reusable input with label, error, hint, icon support
 * Includes animated focus states and validation feedback
 */

import { useState, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';

// ─── Input Component ──────────────────────────────────────────────────────────
const Input = forwardRef(function Input({
  label,
  type        = 'text',
  placeholder = '',
  value,
  onChange,
  onBlur,
  onFocus,
  error,
  hint,
  success,
  icon,           // Left icon element
  iconRight,      // Right icon element
  prefix,         // Text prefix (e.g., "+91")
  suffix,         // Text suffix (e.g., "kg")
  disabled   = false,
  required   = false,
  className  = '',
  inputClassName = '',
  name,
  id,
  maxLength,
  autoComplete,
  autoFocus,
  readOnly,
  ...props
}, ref) {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused,    setIsFocused]    = useState(false);

  // Determine actual input type
  const inputType = type === 'password'
    ? (showPassword ? 'text' : 'password')
    : type;

  // Determine border color based on state
  const borderColor = error
    ? 'border-red-400 focus-within:border-red-500 focus-within:ring-red-200'
    : success
    ? 'border-emerald-400 focus-within:border-emerald-500 focus-within:ring-emerald-200'
    : isFocused
    ? 'border-indigo-400 focus-within:ring-indigo-200'
    : 'border-gray-200 hover:border-gray-300';

  return (
    <div className={`w-full ${className}`}>

      {/* ── Label ── */}
      {label && (
        <label
          htmlFor={id || name}
          className="block text-sm font-semibold text-gray-700 mb-1.5"
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      {/* ── Input Wrapper ── */}
      <div
        className={`
          relative flex items-center w-full
          bg-white border-2 rounded-xl
          transition-all duration-200
          focus-within:ring-3 focus-within:ring-opacity-20
          ${borderColor}
          ${disabled ? 'opacity-60 cursor-not-allowed bg-gray-50' : ''}
        `}
      >
        {/* Left icon */}
        {icon && (
          <div className="pl-3 flex-shrink-0 text-gray-400">
            {icon}
          </div>
        )}

        {/* Prefix text */}
        {prefix && (
          <span className="pl-3 text-gray-500 font-medium text-sm flex-shrink-0 select-none">
            {prefix}
          </span>
        )}

        {/* Actual input element */}
        <input
          ref={ref}
          id={id || name}
          name={name}
          type={inputType}
          value={value}
          onChange={onChange}
          onFocus={(e) => {
            setIsFocused(true);
            if (onFocus) onFocus(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            if (onBlur) onBlur(e);
          }}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          readOnly={readOnly}
          className={`
            flex-1 min-w-0 py-3 px-3
            text-gray-900 placeholder-gray-400
            bg-transparent border-none outline-none
            text-sm font-medium
            disabled:cursor-not-allowed
            ${inputClassName}
          `}
          {...props}
        />

        {/* Suffix text */}
        {suffix && (
          <span className="pr-3 text-gray-500 font-medium text-sm flex-shrink-0 select-none">
            {suffix}
          </span>
        )}

        {/* Password toggle */}
        {type === 'password' && (
          <button
            type="button"
            onClick={() => setShowPassword(p => !p)}
            className="pr-3 flex-shrink-0 text-gray-400 hover:text-gray-600
                       transition-colors duration-200 focus:outline-none"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}

        {/* Right icon / validation icon */}
        {!type !== 'password' && (error || success) ? (
          <div className="pr-3 flex-shrink-0">
            {error   && <AlertCircle  size={18} className="text-red-500" />}
            {success && <CheckCircle  size={18} className="text-emerald-500" />}
          </div>
        ) : iconRight ? (
          <div className="pr-3 flex-shrink-0 text-gray-400">
            {iconRight}
          </div>
        ) : null}
      </div>

      {/* ── Error / Hint Messages ── */}
      <AnimatePresence mode="wait">
        {error && (
          <motion.p
            key="error"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{    opacity: 0, y: -5 }}
            transition={{ duration: 0.2 }}
            className="mt-1.5 text-xs font-medium text-red-500 flex items-center gap-1"
          >
            <AlertCircle size={12} />
            {error}
          </motion.p>
        )}

        {!error && success && (
          <motion.p
            key="success"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{    opacity: 0, y: -5 }}
            transition={{ duration: 0.2 }}
            className="mt-1.5 text-xs font-medium text-emerald-600 flex items-center gap-1"
          >
            <CheckCircle size={12} />
            {success}
          </motion.p>
        )}

        {!error && !success && hint && (
          <motion.p
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-1.5 text-xs text-gray-500"
          >
            {hint}
          </motion.p>
        )}
      </AnimatePresence>

    </div>
  );
});

export default Input;

// ─── Textarea Variant ─────────────────────────────────────────────────────────
export function Textarea({
  label,
  placeholder = '',
  value,
  onChange,
  error,
  hint,
  rows       = 4,
  disabled   = false,
  required   = false,
  className  = '',
  name,
  id,
  maxLength,
  ...props
}) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={id || name}
          className="block text-sm font-semibold text-gray-700 mb-1.5"
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className={`
        relative bg-white border-2 rounded-xl
        transition-all duration-200
        focus-within:ring-3 focus-within:ring-opacity-20
        ${error
          ? 'border-red-400 focus-within:border-red-500 focus-within:ring-red-200'
          : isFocused
          ? 'border-indigo-400 focus-within:ring-indigo-200'
          : 'border-gray-200 hover:border-gray-300'
        }
        ${disabled ? 'opacity-60 bg-gray-50' : ''}
      `}>
        <textarea
          id={id || name}
          name={name}
          value={value}
          onChange={onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          rows={rows}
          maxLength={maxLength}
          className="w-full px-3 py-3 text-gray-900 placeholder-gray-400
                     bg-transparent border-none outline-none resize-none
                     text-sm font-medium leading-relaxed"
          {...props}
        />

        {/* Character count */}
        {maxLength && (
          <div className="absolute bottom-2 right-3 text-xs text-gray-400">
            {(value || '').length}/{maxLength}
          </div>
        )}
      </div>

      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="mt-1.5 text-xs font-medium text-red-500 flex items-center gap-1"
          >
            <AlertCircle size={12} />
            {error}
          </motion.p>
        )}
        {!error && hint && (
          <p className="mt-1.5 text-xs text-gray-500">{hint}</p>
        )}
      </AnimatePresence>
    </div>
  );
}