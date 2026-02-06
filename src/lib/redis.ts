/**
 * Redis client configuration with fallback to in-memory cache
 * Supports distributed caching across multiple instances
 */

import Redis from 'ioredis';

// Redis configuration
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const REDIS_PASSWORD = process.env.REDIS_PASSWORD;
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');

let redisClient: Redis | null = null;
let isConnected = false;

/**
 * Initialize Redis client with automatic fallback
 */
export function initializeRedis(): Redis | null {
  // If Redis URL is explicitly disabled, use in-memory cache
  if (REDIS_URL === 'disabled' || REDIS_URL === 'none') {
    console.log('[Redis] Cache disabled (in-memory only)');
    return null;
  }

  try {
    if (REDIS_URL.startsWith('redis://') || REDIS_URL.startsWith('rediss://')) {
      // Use connection string
      redisClient = new Redis(REDIS_URL, {
        retryStrategy: (times) => Math.min(times * 50, 2000),
        maxRetriesPerRequest: 3,
        enableReadyCheck: false,
        enableOfflineQueue: false,
      });
    } else {
      // Use host/port configuration
      redisClient = new Redis({
        host: REDIS_HOST,
        port: REDIS_PORT,
        password: REDIS_PASSWORD,
        retryStrategy: (times) => Math.min(times * 50, 2000),
        maxRetriesPerRequest: 3,
        enableReadyCheck: false,
        enableOfflineQueue: false,
      });
    }

    redisClient.on('connect', () => {
      isConnected = true;
      console.log('[Redis] Connected successfully');
    });

    redisClient.on('error', (err) => {
      console.warn('[Redis] Connection error:', err.message);
      console.warn('[Redis] Falling back to in-memory cache');
      isConnected = false;
    });

    redisClient.on('close', () => {
      isConnected = false;
      console.log('[Redis] Connection closed');
    });

    return redisClient;
  } catch (error) {
    console.warn('[Redis] Initialization error:', error);
    console.warn('[Redis] Using in-memory cache fallback');
    return null;
  }
}

/**
 * Get Redis client instance
 */
export function getRedisClient(): Redis | null {
  if (!redisClient) {
    redisClient = initializeRedis();
  }
  return redisClient;
}

/**
 * Check if Redis is connected
 */
export function isRedisConnected(): boolean {
  return isConnected && redisClient !== null;
}

/**
 * Set value in Redis with expiration
 */
export async function redisSet(
  key: string,
  value: any,
  ttlSeconds: number = 300
): Promise<boolean> {
  const client = getRedisClient();

  if (!client || !isConnected) {
    return false;
  }

  try {
    const serialized = JSON.stringify(value);
    await client.setex(key, ttlSeconds, serialized);
    return true;
  } catch (error) {
    console.error('[Redis] Set error:', error);
    return false;
  }
}

/**
 * Get value from Redis
 */
export async function redisGet<T>(key: string): Promise<T | null> {
  const client = getRedisClient();

  if (!client || !isConnected) {
    return null;
  }

  try {
    const value = await client.get(key);
    if (!value) return null;

    try {
      return JSON.parse(value) as T;
    } catch {
      // If it's not JSON, return as string
      return value as unknown as T;
    }
  } catch (error) {
    console.error('[Redis] Get error:', error);
    return null;
  }
}

/**
 * Delete key from Redis
 */
export async function redisDel(key: string): Promise<boolean> {
  const client = getRedisClient();

  if (!client || !isConnected) {
    return false;
  }

  try {
    await client.del(key);
    return true;
  } catch (error) {
    console.error('[Redis] Delete error:', error);
    return false;
  }
}

/**
 * Delete keys matching pattern
 */
export async function redisDelPattern(pattern: string): Promise<number> {
  const client = getRedisClient();

  if (!client || !isConnected) {
    return 0;
  }

  try {
    const keys = await client.keys(pattern);
    if (keys.length === 0) return 0;

    await client.del(...keys);
    return keys.length;
  } catch (error) {
    console.error('[Redis] Delete pattern error:', error);
    return 0;
  }
}

/**
 * Flush all keys from current Redis database
 */
export async function redisFlush(): Promise<boolean> {
  const client = getRedisClient();

  if (!client || !isConnected) {
    return false;
  }

  try {
    await client.flushdb();
    return true;
  } catch (error) {
    console.error('[Redis] Flush error:', error);
    return false;
  }
}

/**
 * Increment counter in Redis
 */
export async function redisIncr(key: string): Promise<number> {
  const client = getRedisClient();

  if (!client || !isConnected) {
    return 0;
  }

  try {
    return await client.incr(key);
  } catch (error) {
    console.error('[Redis] Increment error:', error);
    return 0;
  }
}

/**
 * Set expiration on key
 */
export async function redisExpire(key: string, ttlSeconds: number): Promise<boolean> {
  const client = getRedisClient();

  if (!client || !isConnected) {
    return false;
  }

  try {
    const result = await client.expire(key, ttlSeconds);
    return result === 1;
  } catch (error) {
    console.error('[Redis] Expire error:', error);
    return false;
  }
}

/**
 * Get time to live for key
 */
export async function redisTTL(key: string): Promise<number> {
  const client = getRedisClient();

  if (!client || !isConnected) {
    return -1;
  }

  try {
    return await client.ttl(key);
  } catch (error) {
    console.error('[Redis] TTL error:', error);
    return -1;
  }
}

/**
 * Close Redis connection
 */
export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    isConnected = false;
  }
}

// Initialize on import
initializeRedis();
