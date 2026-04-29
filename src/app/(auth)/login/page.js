'use client';

/**
 * Login Page
 * Phone OTP-based authentication
 * Fixed import paths: (auth)/login/page.js is 3 levels deep
 */

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, RefreshCw, Eye } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth.js';
import Button from '../../../components/ui/Button.js';
import Input from '../../../components/ui/Input.js';

// ─── Demo Accounts ────────────────────────────────────────────────────────────
const DEMO_ACCOUNTS = [
  { role: 'Customer',         phone: '9999999991', name: 'Priya Sharma',   emoji: '👤' },
  { role: 'Store Owner',      phone: '9999999992', name: 'Sunil Menon',    emoji: '🏪' },
  { role: 'Rider',            phone: '9999999993', name: 'Ravi Kumar',     emoji: '🏍️' },
  { role: 'Super Admin',      phone: '9999999994', name: 'Admin',          emoji: '⚙️' },
  { role: 'Regional Manager', phone: '9999999996', name: 'Deepa Krishnan', emoji: '🗺️' },
  { role: 'Support Agent',    phone: '9999999997', name: 'Arjun Pillai',   emoji: '🎧' }
];

// ─── OTP Input Component ──────────────────────────────────────────────────────
function OTPInput({ value, onChange, disabled }) {
  const inputs = useRef([]);

  const handleChange = (index, val) => {
    if (!/^\d*$/.test(val)) return;
    const newOTP  = value.split('');
    newOTP[index] = val.slice(-1);
    const joined  = newOTP.join('');
    onChange(joined);
    if (val && index < 5) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft'  && index > 0) inputs.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < 5) inputs.current[index + 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    onChange(pasted);
    const lastIdx = Math.min(pasted.length, 5);
    inputs.current[lastIdx]?.focus();
  };

  return (
    <div className="flex gap-2 justify-between">
      {Array.from({ length: 6 }).map((_, i) => (
        <motion.input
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
          whileFocus={{ scale: 1.05 }}
          className={`w-12 h-14 text-center text-xl font-black rounded-xl border-2 focus:outline-none transition-all duration-200 ${
            value[i]
              ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
              : 'border-gray-200 bg-white text-gray-900'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : ''} focus:border-indigo-500 focus:bg-indigo-50`}
        />
      ))}
    </div>
  );
}

// ─── Main Login Page ──────────────────────────────────────────────────────────
export default function LoginPage() {
  const { sendOTP, verifyOTP, otpSent, otpPhone, sendingOTP, verifying, resetOTP } = useAuth();

  const [phone,      setPhone]      = useState('');
  const [otp,        setOTP]        = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [otpError,   setOtpError]   = useState('');
  const [countdown,  setCountdown]  = useState(0);
  const [showDemo,   setShowDemo]   = useState(false);

  // Countdown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown(c => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Send OTP
  const handleSendOTP = async () => {
    setPhoneError('');
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setPhoneError('Please enter a valid 10-digit phone number');
      return;
    }
    const result = await sendOTP(cleaned);
    if (result.success) {
      setCountdown(60);
      setOTP('');
    }
  };

  // Verify OTP
  const handleVerifyOTP = async () => {
    setOtpError('');
    if (otp.length !== 6) {
      setOtpError('Please enter the 6-digit OTP');
      return;
    }
    const result = await verifyOTP(otp);
    if (!result.success) {
      setOtpError(result.error || 'Invalid OTP. Please try again.');
      setOTP('');
    }
  };

  // Fill demo account
  const fillDemo = (demoPhone) => {
    setPhone(demoPhone);
    setShowDemo(false);
    setPhoneError('');
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-3xl font-black text-gray-900 mb-2">
          {otpSent ? 'Enter OTP' : 'Welcome Back 👋'}
        </h1>
        <p className="text-gray-500">
          {otpSent
            ? `OTP sent to +91 ${otpPhone?.substring(0, 5)}XXXXX`
            : 'Enter your phone number to continue'
          }
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!otpSent ? (
          // ── PHONE STEP ──
          <motion.div
            key="phone"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            <Input
              label="Phone Number"
              type="tel"
              value={phone}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                setPhone(val);
                setPhoneError('');
              }}
              placeholder="9876543210"
              prefix="+91"
              error={phoneError}
              maxLength={10}
              onKeyDown={(e) => e.key === 'Enter' && handleSendOTP()}
              autoFocus
              required
            />

            <Button
              onClick={handleSendOTP}
              loading={sendingOTP}
              fullWidth
              size="lg"
              iconRight={<ArrowRight size={20} />}
              disabled={phone.replace(/\D/g,'').length !== 10}
            >
              Send OTP
            </Button>

            {/* Demo accounts toggle */}
            <div className="text-center">
              <button
                onClick={() => setShowDemo(!showDemo)}
                className="text-sm font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 mx-auto transition-colors"
              >
                <Eye size={14} />
                {showDemo ? 'Hide' : 'View'} demo accounts
              </button>
            </div>

            {/* Demo accounts panel */}
            <AnimatePresence>
              {showDemo && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-2">
                    <p className="text-xs font-black text-indigo-800 uppercase tracking-wider mb-3">
                      🧪 Demo Accounts (OTP: 123456)
                    </p>
                    {DEMO_ACCOUNTS.map((acc) => (
                      <motion.button
                        key={acc.phone}
                        whileHover={{ x: 3 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => fillDemo(acc.phone)}
                        className="w-full flex items-center justify-between p-2.5 bg-white hover:bg-indigo-100 rounded-xl text-left transition-all border border-indigo-100"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base">{acc.emoji}</span>
                          <div>
                            <p className="text-xs font-black text-gray-900">{acc.name}</p>
                            <p className="text-xs text-indigo-600">{acc.role}</p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-gray-500">{acc.phone}</span>
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

        ) : (
          // ── OTP STEP ──
          <motion.div
            key="otp"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-5"
          >
            {/* OTP boxes */}
            <div>
              <p className="text-sm font-bold text-gray-700 mb-3">Enter 6-digit OTP</p>
              <OTPInput value={otp} onChange={setOTP} disabled={verifying} />
              <AnimatePresence>
                {otpError && (
                  <motion.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-xs text-red-500 font-bold mt-2 flex items-center gap-1"
                  >
                    ⚠️ {otpError}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Demo hint */}
            <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
              <span>💡</span>
              <p className="text-xs font-bold text-amber-800">
                Demo OTP: <span className="font-black tracking-widest">1 2 3 4 5 6</span>
              </p>
            </div>

            <Button
              onClick={handleVerifyOTP}
              loading={verifying}
              fullWidth
              size="lg"
              disabled={otp.length !== 6}
            >
              Verify &amp; Login
            </Button>

            {/* Resend + Change */}
            <div className="flex items-center justify-between text-sm">
              <button
                onClick={() => resetOTP?.()}
                className="font-bold text-gray-500 hover:text-gray-700 transition-colors"
              >
                ← Change number
              </button>

              {countdown > 0 ? (
                <span className="text-gray-400 font-medium">Resend in {countdown}s</span>
              ) : (
                <button
                  onClick={handleSendOTP}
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
      </AnimatePresence>

      {/* Register link */}
      <div className="text-center pt-2 border-t border-gray-100">
        <p className="text-sm text-gray-500">
          New to QuickDrop?{' '}
          <Link href="/register" className="text-indigo-600 font-black hover:text-indigo-800 transition-colors">
            Create an account →
          </Link>
        </p>
      </div>
    </div>
  );
}