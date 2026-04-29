// Redis connection manager using ioredis
// Production-ready with singleton pattern
// Used for caching, sessions, rate limiting, real-time state

import Redis from "ioredis";

// Validate env variable
if (!process.env.REDIS_URL) {
  throw new Error("❌ REDIS_URL is not defined in .env.local");
}

const REDIS_URL = process.env.REDIS_URL;

// Global cache to prevent multiple instances
let redisClient = global.redis;

if (!redisClient) {
  redisClient = new Redis(REDIS_URL, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: false,
    reconnectOnError: (err) => {
      console.error("🔁 Redis reconnecting due to error:", err.message);
      return true;
    },
  });

  global.redis = redisClient;
}

// Event listeners
redisClient.on("connect", () => {
  console.log("✅ Redis connected");
});

redisClient.on("error", (err) => {
  console.error("❌ Redis error:", err.message);
});

redisClient.on("close", () => {
  console.warn("⚠️ Redis connection closed");
});

/**
 * Get Redis instance
 */
export function getRedis() {
  return redisClient;
}

/**
 * Helper: Set JSON value
 */
export async function setJSON(key, value, ttlSeconds = null) {
  try {
    const stringified = JSON.stringify(value);

    if (ttlSeconds) {
      await redisClient.set(key, stringified, "EX", ttlSeconds);
    } else {
      await redisClient.set(key, stringified);
    }
  } catch (error) {
    console.error("❌ Redis setJSON error:", error.message);
  }
}

/**
 * Helper: Get JSON value
 */
export async function getJSON(key) {
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error("❌ Redis getJSON error:", error.message);
    return null;
  }
}

/**
 * Helper: Delete key
 */
export async function deleteKey(key) {
  try {
    await redisClient.del(key);
  } catch (error) {
    console.error("❌ Redis delete error:", error.message);
  }
}

/**
 * Gracefully close Redis connection
 */
export async function disconnectRedis() {
  try {
    await redisClient.quit();
    console.log("🔌 Redis disconnected");
  } catch (error) {
    console.error("❌ Redis disconnection error:", error.message);
  }
}

export default redisClient;