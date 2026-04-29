/**
 * POST /api/auth/send-otp
 * Sends OTP to phone number via SMS or returns demo OTP
 * Rate limited: 5 requests per hour per phone
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import OtpVerification from '../../../../lib/db/models/OtpVerification.js';
import { rateLimitOTP, rateLimitResponse, getClientIP } from '../../../../lib/middleware/rateLimit.js';
import { cleanPhone, isValidPhone } from '../../../../lib/helpers.js';

// ─── Generate 6-digit OTP ─────────────────────────────────────────────────────
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ─── Send SMS via MSG91 ───────────────────────────────────────────────────────
async function sendSMS(phone, otp) {
  // In demo mode, skip actual SMS
  if (process.env.DEMO_MODE === 'true') {
    console.log(`📱 DEMO OTP for +91${phone}: ${otp}`);
    return { success: true, demo: true };
  }

  // MSG91 Integration
  const authKey    = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;
  const senderId   = process.env.MSG91_SENDER_ID || 'QKDRP';

  if (!authKey || !templateId) {
    // Fallback to demo mode if keys not configured
    console.log(`📱 OTP (no SMS configured) for +91${phone}: ${otp}`);
    return { success: true, demo: true };
  }

  try {
    const response = await fetch('https://api.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'authkey':      authKey
      },
      body: JSON.stringify({
        template_id: templateId,
        mobile:      `91${phone}`,
        authkey:     authKey,
        otp,
        sender:      senderId
      })
    });

    const data = await response.json();

    if (data.type === 'success') {
      return { success: true };
    }

    throw new Error(data.message || 'SMS sending failed');
  } catch (error) {
    console.error('SMS send error:', error.message);
    // Fallback: return OTP in response body for development
    return { success: true, fallback: true, otp: process.env.NODE_ENV === 'development' ? otp : undefined };
  }
}

// ─── Route Handler ────────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const body = await request.json();
    const { phone: rawPhone } = body;

    // Clean and validate phone
    const phone = cleanPhone(rawPhone || '');

    if (!isValidPhone(phone)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Please enter a valid 10-digit Indian phone number', error: 'INVALID_PHONE' },
        { status: 400 }
      );
    }

    // ── Rate limiting: max 5 OTPs per hour per phone ──────────────────────
    const ip          = getClientIP(request);
    const rateResult  = await rateLimitOTP(phone);

    if (!rateResult.allowed) {
      return rateLimitResponse(
        rateResult.resetIn,
        `Too many OTP requests. Please wait ${Math.ceil(rateResult.resetIn / 60)} minute(s) before trying again.`
      );
    }

    // ── Connect to database ───────────────────────────────────────────────
    await connectDB();

    // ── Generate OTP ──────────────────────────────────────────────────────
    // In demo mode, always use the demo OTP
    const isDemoPhone = ['9999999991','9999999992','9999999993','9999999994',
                         '9999999995','9999999996','9999999997','9999999998',
                         '9999999999','9999999000','9999999001'].includes(phone);

    const otp        = (process.env.DEMO_MODE === 'true' || isDemoPhone)
                       ? (process.env.DEMO_OTP || '123456')
                       : generateOTP();

    const expirySeconds = parseInt(process.env.OTP_EXPIRY_SECONDS || '60');
    const expiresAt     = new Date(Date.now() + expirySeconds * 1000);

    // ── Save OTP to database (delete any existing first) ─────────────────
    await OtpVerification.deleteMany({ phone });

    await OtpVerification.create({
      phone,
      otp,
      attempts:  0,
      isUsed:    false,
      expiresAt
    });

    // ── Send SMS ──────────────────────────────────────────────────────────
    const smsResult = await sendSMS(phone, otp);

    // ── Build response ────────────────────────────────────────────────────
    const responseData = {
      phone,
      expiresIn: expirySeconds,
      // Only include OTP in response during development
      ...(process.env.NODE_ENV === 'development' && { debugOtp: otp }),
      ...(isDemoPhone && { note: 'Demo account - use OTP: 123456' })
    };

    return NextResponse.json({
      success: true,
      data:    responseData,
      message: isDemoPhone
        ? 'Demo OTP: 123456 (no SMS sent for demo accounts)'
        : `OTP sent to +91 ${phone.substring(0,5)}XXXXX`,
      error: null
    });

  } catch (error) {
    console.error('send-otp error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to send OTP. Please try again.', error: error.message },
      { status: 500 }
    );
  }
}