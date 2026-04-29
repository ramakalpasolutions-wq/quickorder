'use client';

/**
 * Register Page
 * Fixed import paths: (auth)/register/page.js is 3 levels deep from src/
 */

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, Check, RefreshCw } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth.js';
import Button from '../../../components/ui/Button.js';
import Input from '../../../components/ui/Input.js';
import Stepper from '../../../components/ui/Stepper.js';

// ─── Role Options ─────────────────────────────────────────────────────────────
const ROLES = [
  {
    id:       'customer',
    label:    'Customer',
    emoji:    '🛒',
    desc:     'Order food, groceries, medicines and more',
    gradient: 'from-indigo-500 to-purple-600',
    bg:       'bg-indigo-50',
    border:   'border-indigo-300'
  },
  {
    id:       'store_owner',
    label:    'Store Owner',
    emoji:    '🏪',
    desc:     'List your store and start receiving orders',
    gradient: 'from-orange-500 to-red-500',
    bg:       'bg-orange-50',
    border:   'border-orange-300'
  },
  {
    id:       'rider',
    label:    'Delivery Rider',
    emoji:    '🏍️',
    desc:     'Earn by delivering orders in your area',
    gradient: 'from-emerald-500 to-teal-600',
    bg:       'bg-emerald-50',
    border:   'border-emerald-300'
  }
];

// ─── OTP Input ────────────────────────────────────────────────────────────────
function OTPInput({ value, onChange, disabled }) {
  const inputs = useRef([]);

  const handleChange = (index, val) => {
    if (!/^\d*$/.test(val)) return;
    const newOTP  = value.split('');
    newOTP[index] = val.slice(-1);
    onChange(newOTP.join(''));
    if (val && index < 5) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    onChange(pasted);
    inputs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div className="flex gap-2 justify-center">
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { inputs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ''}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          disabled={disabled}
          style={{ height: '52px' }}
          className={`w-11 text-center text-xl font-black rounded-xl border-2 focus:outline-none transition-all duration-200 ${
            value[i]
              ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
              : 'border-gray-200 bg-white'
          } ${disabled ? 'opacity-60' : ''} focus:border-indigo-500`}
        />
      ))}
    </div>
  );
}

// ─── Main Register Page ───────────────────────────────────────────────────────
export default function RegisterPage() {
  const { sendOTP, verifyOTP, sendingOTP, verifying } = useAuth();

  const [step,      setStep]      = useState(0);
  const [role,      setRole]      = useState('');
  const [name,      setName]      = useState('');
  const [phone,     setPhone]     = useState('');
  const [otp,       setOTP]       = useState('');
  const [countdown, setCountdown] = useState(0);
  const [errors,    setErrors]    = useState({});

  const steps = ['Role', 'Info', 'Verify', 'Done'];

  // Countdown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown(c => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Step 1: Role selection
  const handleRoleSelect = (roleId) => {
    setRole(roleId);
    setStep(1);
  };

  // Step 2: Basic info submit
  const handleInfoSubmit = async () => {
    const errs = {};
    if (!name.trim() || name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) errs.phone = 'Please enter a valid 10-digit phone number';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const result = await sendOTP(cleanPhone);
    if (result.success) {
      setCountdown(60);
      setStep(2);
    }
  };

  // Step 3: OTP verify
  const handleVerify = async () => {
    if (otp.length !== 6) {
      setErrors({ otp: 'Please enter all 6 digits' });
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    const result = await verifyOTP(otp, name.trim(), role);
    if (result.success) {
      setStep(3);
    } else {
      setErrors({ otp: result.error || 'Invalid OTP. Please try again.' });
      setOTP('');
    }
  };

  // Resend OTP
  const handleResend = async () => {
    const cleanPhone = phone.replace(/\D/g, '');
    const result = await sendOTP(cleanPhone);
    if (result.success) {
      setCountdown(60);
      setOTP('');
    }
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      {step < 3 && (
        <div>
          <h1 className="text-3xl font-black text-gray-900 mb-2">
            {step === 0 ? 'Create Account 🚀' :
             step === 1 ? 'Your Details'      :
                          'Verify Phone'      }
          </h1>
          <p className="text-gray-500 text-sm mb-5">
            {step === 0 ? 'Choose how you want to use QuickDrop' :
             step === 1 ? 'Tell us a bit about yourself'          :
                          `OTP sent to +91 ${phone.replace(/\D/g,'').substring(0,5)}XXXXX`}
          </p>
          <Stepper steps={steps.slice(0, 3)} current={step} className="mb-6" />
        </div>
      )}

      <AnimatePresence mode="wait">

        {/* STEP 0: Role Selection */}
        {step === 0 && (
          <motion.div
            key="role"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-3"
          >
            {ROLES.map((r, i) => (
              <motion.button
                key={r.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleRoleSelect(r.id)}
                className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all duration-200 group ${
                  role === r.id
                    ? `${r.bg} ${r.border} shadow-md`
                    : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${r.gradient} flex items-center justify-center text-3xl flex-shrink-0 shadow-md`}>
                  {r.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-black text-gray-900 text-base">{r.label}</p>
                  <p className="text-gray-500 text-sm mt-0.5">{r.desc}</p>
                </div>
                <ArrowRight size={18} className="text-gray-400 group-hover:text-gray-600 transition-colors flex-shrink-0" />
              </motion.button>
            ))}
          </motion.div>
        )}

        {/* STEP 1: Basic Info */}
        {step === 1 && (
          <motion.div
            key="info"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            {/* Selected role badge */}
            <div className="flex items-center gap-2 p-3 bg-indigo-50 border border-indigo-200 rounded-xl">
              <span className="text-xl">{ROLES.find(r => r.id === role)?.emoji}</span>
              <div>
                <p className="text-xs text-indigo-600 font-bold uppercase tracking-wide">Registering as</p>
                <p className="text-sm font-black text-indigo-900">{ROLES.find(r => r.id === role)?.label}</p>
              </div>
              <button
                onClick={() => setStep(0)}
                className="ml-auto text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                Change
              </button>
            </div>

            <Input
              label="Full Name"
              value={name}
              onChange={(e) => { setName(e.target.value); setErrors({}); }}
              placeholder="Priya Sharma"
              error={errors.name}
              required
              autoFocus
            />

            <Input
              label="Phone Number"
              type="tel"
              value={phone}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                setPhone(val);
                setErrors({});
              }}
              placeholder="9876543210"
              prefix="+91"
              error={errors.phone}
              maxLength={10}
              onKeyDown={(e) => e.key === 'Enter' && handleInfoSubmit()}
              required
            />

            <div className="flex gap-3 pt-2">
              <Button variant="ghost" onClick={() => setStep(0)} icon={<ArrowLeft size={16} />}>
                Back
              </Button>
              <Button
                onClick={handleInfoSubmit}
                loading={sendingOTP}
                fullWidth
                iconRight={<ArrowRight size={16} />}
                disabled={!name.trim() || phone.replace(/\D/g,'').length !== 10}
              >
                Send OTP
              </Button>
            </div>
          </motion.div>
        )}

        {/* STEP 2: OTP Verify */}
        {step === 2 && (
          <motion.div
            key="otp"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-5"
          >
            <OTPInput
              value={otp}
              onChange={(val) => { setOTP(val); setErrors({}); }}
              disabled={verifying}
            />

            {/* Demo hint */}
            <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
              <span>💡</span>
              <p className="text-xs font-bold text-amber-800">
                For testing, use OTP: <span className="font-black tracking-widest">1 2 3 4 5 6</span>
              </p>
            </div>

            {errors.otp && (
              <p className="text-xs text-red-500 font-bold">⚠️ {errors.otp}</p>
            )}

            <Button
              onClick={handleVerify}
              loading={verifying}
              fullWidth
              size="lg"
              disabled={otp.length !== 6}
              icon={<Check size={18} />}
            >
              Verify &amp; Create Account
            </Button>

            <div className="flex items-center justify-between text-sm">
              <button
                onClick={() => { setStep(1); setOTP(''); }}
                className="font-bold text-gray-500 hover:text-gray-700"
              >
                ← Change number
              </button>
              {countdown > 0 ? (
                <span className="text-gray-400 font-medium">Resend in {countdown}s</span>
              ) : (
                <button
                  onClick={handleResend}
                  disabled={sendingOTP}
                  className="font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors"
                >
                  <RefreshCw size={13} />
                  Resend OTP
                </button>
              )}
            </div>
          </motion.div>
        )}

        {/* STEP 3: Success */}
        {step === 3 && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-6 space-y-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', duration: 0.8, bounce: 0.5 }}
              className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-green-500 rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-emerald-200 text-5xl"
            >
              🎉
            </motion.div>

            <div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">
                Welcome, {name.split(' ')[0]}!
              </h2>
              <p className="text-gray-500 leading-relaxed">
                Your account has been created successfully.
                {role === 'customer'    && ' Start exploring stores near you!'}
                {role === 'store_owner' && ' Set up your store and start receiving orders!'}
                {role === 'rider'       && ' Go online and start earning!'}
              </p>
            </div>

            <motion.div
              animate={{ scale: [1, 1.02, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="inline-flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-full font-bold"
            >
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              Redirecting to your dashboard...
            </motion.div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* Login link */}
      {step < 3 && (
        <div className="text-center pt-2 border-t border-gray-100">
          <p className="text-sm text-gray-500">
            Already have an account?{' '}
            <Link href="/login" className="text-indigo-600 font-black hover:text-indigo-800 transition-colors">
              Login →
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}