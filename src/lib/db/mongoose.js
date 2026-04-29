/**
 * MongoDB Connection via Mongoose
 * Singleton pattern — reuses connection across hot reloads in dev
 * Auto-registers all models on first connect to prevent MissingSchemaError
 */

import mongoose from 'mongoose';

// ─── Global connection cache (survives Next.js hot reloads in dev) ────────────
let cached = global._mongoose;
if (!cached) {
  cached = global._mongoose = { conn: null, promise: null };
}

// ─── connectDB ────────────────────────────────────────────────────────────────
export default async function connectDB() {
  // Return existing connection immediately
  if (cached.conn) return cached.conn;

  // Wait for in-flight connection promise
  if (!cached.promise) {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error(
        'MONGODB_URI is not set in .env.local. ' +
        'Please add your MongoDB Atlas connection string.'
      );
    }

    const opts = {
      dbName:                   process.env.MONGODB_DB_NAME || 'hyperlocal_delivery',
      bufferCommands:           false,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS:          45000
    };

    cached.promise = mongoose
      .connect(uri, opts)
      .then(async (instance) => {
        console.log(`✅ MongoDB connected: ${instance.connection.host}`);

        // Register all models so .populate() never throws MissingSchemaError.
        // Dynamic import path must be absolute from this file's location.
        // This file is at: src/lib/db/mongoose.js
        // models/index.js is at: src/lib/db/models/index.js
        try {
          const { default: registerModels } = await import('./models/index.js');
        } catch (err) {
          // Log but don't crash — models may already be registered
          console.warn('⚠️  Model auto-registration warning:', err.message);
        }

        return instance;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    // Reset on failure so next request retries
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}