/**
 * POST /api/auth/verify-otp
 * Verifies OTP and returns JWT tokens
 * Creates new user if phone not registered
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import User from '../../../../lib/db/models/User.js';
import OtpVerification from '../../../../lib/db/models/OtpVerification.js';
import {
  generateTokenPair,
  setAuthCookies
} from '../../../../lib/middleware/auth.js';
import { getRedis } from '../../../../lib/db/redis.js';
import { cleanPhone, isValidPhone, isValidOTP, generateReferralCode } from '../../../../lib/helpers.js';
import { TIME } from '../../../../lib/constants.js';

// ─── Route Handler ────────────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const body = await request.json();
    const { phone: rawPhone, otp, name, role, referralCode } = body;

    // ── Validate inputs ───────────────────────────────────────────────────
    const phone = cleanPhone(rawPhone || '');

    if (!isValidPhone(phone)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Invalid phone number', error: 'INVALID_PHONE' },
        { status: 400 }
      );
    }

    if (!isValidOTP(otp)) {
      return NextResponse.json(
        { success: false, data: null, message: 'OTP must be 6 digits', error: 'INVALID_OTP' },
        { status: 400 }
      );
    }

    // ── Connect to database ───────────────────────────────────────────────
    await connectDB();

    // ── Find OTP record ───────────────────────────────────────────────────
    const otpRecord = await OtpVerification.findOne({
      phone,
      isUsed:    false,
      expiresAt: { $gt: new Date() }
    });

    if (!otpRecord) {
      return NextResponse.json(
        { success: false, data: null, message: 'OTP expired or not found. Please request a new OTP.', error: 'OTP_EXPIRED' },
        { status: 400 }
      );
    }

    // ── Check max attempts ────────────────────────────────────────────────
    const maxAttempts = parseInt(process.env.OTP_MAX_ATTEMPTS || '3');

    if (otpRecord.attempts >= maxAttempts) {
      await OtpVerification.findByIdAndDelete(otpRecord._id);
      return NextResponse.json(
        { success: false, data: null, message: 'Too many failed attempts. Please request a new OTP.', error: 'MAX_ATTEMPTS' },
        { status: 400 }
      );
    }

    // ── Verify OTP ────────────────────────────────────────────────────────
    if (otpRecord.otp !== otp.toString()) {
      // Increment attempt counter
      await OtpVerification.findByIdAndUpdate(otpRecord._id, {
        $inc: { attempts: 1 }
      });

      const remaining = maxAttempts - (otpRecord.attempts + 1);

      return NextResponse.json(
        {
          success: false,
          data:    { attemptsRemaining: remaining },
          message: `Invalid OTP. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`,
          error:   'INVALID_OTP'
        },
        { status: 400 }
      );
    }

    // ── OTP is valid - mark as used ───────────────────────────────────────
    await OtpVerification.findByIdAndUpdate(otpRecord._id, { isUsed: true });

    // ── Find or create user ───────────────────────────────────────────────
    let user = await User.findOne({ phone });
    let isNewUser = false;

    if (!user) {
      // New user registration
      isNewUser = true;

      // Validate role for new users
      const allowedRoles = ['customer', 'store_owner', 'rider'];
      const userRole     = allowedRoles.includes(role) ? role : 'customer';

      // Handle referral
      let referredByUser = null;
      if (referralCode) {
        referredByUser = await User.findOne({ referralCode: referralCode.toUpperCase() });
      }

      // Create new user
      user = await User.create({
        phone,
        name:          name || `User${phone.slice(-4)}`,
        role:          userRole,
        isVerified:    true,
        isActive:      true,
        walletBalance: 0,
        referralCode:  generateReferralCode(name || phone),
        referredBy:    referredByUser?._id || undefined,
        lastLoginAt:   new Date()
      });

      // Give referral bonus if applicable
      if (referredByUser) {
        await User.findByIdAndUpdate(referredByUser._id, {
          $inc: { walletBalance: 50 } // ₹50 referral bonus
        });
      }

    } else {
      // Existing user - update last login
      await User.findByIdAndUpdate(user._id, {
        lastLoginAt: new Date(),
        isVerified:  true
      });
    }

    // ── Check if user is active ───────────────────────────────────────────
    if (!user.isActive) {
      return NextResponse.json(
        { success: false, data: null, message: 'Your account has been suspended. Please contact support.', error: 'ACCOUNT_SUSPENDED' },
        { status: 403 }
      );
    }

    // ── Generate JWT tokens ───────────────────────────────────────────────
    const { accessToken, refreshToken } = generateTokenPair(user._id, user.role);

    // ── Cache session in Redis ────────────────────────────────────────────
    try {
      const redis = await getRedis();
      if (redis) {
        const sessionData = {
          userId:   user._id.toString(),
          role:     user.role,
          name:     user.name,
          phone:    user.phone,
          loginAt:  new Date().toISOString()
        };
        // Session TTL: 7 days
        await redis.setex(
          `session:${user._id}`,
          TIME.REFRESH_TOKEN_MS / 1000,
          JSON.stringify(sessionData)
        );
      }
    } catch (redisError) {
      // Redis failure should not block login
      console.warn('Redis session cache failed:', redisError.message);
    }

    // ── Build user response (exclude sensitive fields) ────────────────────
    const userResponse = {
      _id:          user._id,
      name:         user.name,
      phone:        user.phone,
      email:        user.email,
      role:         user.role,
      avatarUrl:    user.avatarUrl,
      isVerified:   user.isVerified,
      walletBalance:user.walletBalance,
      referralCode: user.referralCode,
      addresses:    user.addresses,
      createdAt:    user.createdAt
    };

    // ── Set cookies and return response ───────────────────────────────────
    const response = NextResponse.json({
      success: true,
      data:    {
        user:         userResponse,
        isNewUser,
        accessToken,  // Also include in body for mobile clients
      },
      message: isNewUser ? 'Account created successfully! Welcome to QuickDrop!' : `Welcome back, ${user.name.split(' ')[0]}!`,
      error:   null
    });

    // Set HTTP-only cookies
    setAuthCookies(response, { accessToken, refreshToken });

    return response;

  } catch (error) {
    console.error('verify-otp error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Verification failed. Please try again.', error: error.message },
      { status: 500 }
    );
  }
}