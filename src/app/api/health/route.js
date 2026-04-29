/**
 * GET /api/health
 * Health check endpoint for monitoring
 * Returns status of DB, Redis, and API
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import { getRedis } from '../../../lib/db/redis.js';
import mongoose from 'mongoose';

export async function GET() {
  const startTime = Date.now();

  const health = {
    status:    'ok',
    timestamp: new Date().toISOString(),
    version:   process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    services:  {
      api:      { status: 'ok', responseTimeMs: 0 },
      database: { status: 'unknown', responseTimeMs: 0 },
      redis:    { status: 'unknown', responseTimeMs: 0 }
    }
  };

  // ── Check MongoDB ─────────────────────────────────────────────────────────
  try {
    const dbStart = Date.now();
    await connectDB();

    // Ping the database
    await mongoose.connection.db.admin().ping();

    health.services.database = {
      status:        'ok',
      responseTimeMs: Date.now() - dbStart,
      database:      mongoose.connection.name,
      host:          mongoose.connection.host
    };
  } catch (error) {
    health.status = 'degraded';
    health.services.database = {
      status: 'error',
      error:  error.message
    };
  }

  // ── Check Redis ───────────────────────────────────────────────────────────
  try {
    const redisStart = Date.now();
    const redis      = await getRedis();

    if (redis) {
      await redis.ping();
      health.services.redis = {
        status:        'ok',
        responseTimeMs: Date.now() - redisStart
      };
    } else {
      health.services.redis = { status: 'disabled' };
    }
  } catch (error) {
    // Redis being down is degraded, not error
    health.services.redis = {
      status: 'degraded',
      error:  error.message
    };
  }

  // ── Total response time ───────────────────────────────────────────────────
  health.services.api.responseTimeMs = Date.now() - startTime;

  const httpStatus = health.status === 'ok' ? 200 : 503;

  return NextResponse.json(health, { status: httpStatus });
}