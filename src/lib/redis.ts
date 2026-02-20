/**
 * Redis client configuration with fallback to in-memory cache
 * Uses Redis Labs client for better performance
 */

import { createClient, RedisClientType } from 'redis';

// In-memory cache fallback for when Redis is unavailable
const inMemoryCache = new Map<string, { value: any; expiresAt: number }>();

// Redis configuration from environment
const { REDIS_HOST, REDIS_PORT, REDIS_USERNAME, REDIS_PASSWORD } = process.env;
const parsedRedisPort = REDIS_PORT ? parseInt(REDIS_PORT) : null;
const redisUsername = REDIS_USERNAME || 'default';

const REDIS_CONFIGURED = REDIS_HOST && parsedRedisPort && REDIS_PASSWORD;

let redisClient: RedisClientType | null = null;
let isConnected = false;
let isInitializing = false;

/**
 * Initialize Redis client with automatic fallback
 */
export async function initializeRedis(): Promise<RedisClientType | null> {
  // Prevent race condition on multiple imports
  if (isInitializing) {
    return redisClient;
  }
  if (redisClient !== null) {
    return redisClient;
  }

  // Check if Redis is configured
  if (!REDIS_CONFIGURED) {
    console.warn(
      '[Redis] Configuration incomplete. Required env variables:\n' +
      `  REDIS_HOST: ${REDIS_HOST ? '✓' : '✗'}\n` +
      `  REDIS_PORT: ${REDIS_PORT ? '✓' : '✗'}\n` +
      `  REDIS_PASSWORD: ${REDIS_PASSWORD ? '✓' : '✗'}\n` +
      'Add these to .env.local'
    );
    isInitializing = false;
    return null;
  }

  isInitializing = true;

  try {
    redisClient = createClient({
      username: redisUsername,
      password: REDIS_PASSWORD!,
      socket: {
        host: REDIS_HOST!,
        port: parsedRedisPort!,
        connectTimeout: 10000,
      },
    });

    redisClient.on('error', (err) => {
      console.warn('[Redis] Connection error:', err.message);
      isConnected = false;
    });

    redisClient.on('connect', () => {
      isConnected = true;
      console.log('[Redis] Connected successfully');
    });

    redisClient.on('ready', () => {
      isConnected = true;
      console.log('[Redis] Client ready');
    });

    redisClient.on('end', () => {
      isConnected = false;
      console.log('[Redis] Connection ended');
    });

    await redisClient.connect();
    isInitializing = false;
    return redisClient;
  } catch (error) {
    console.warn('[Redis] Initialization error:', error);
    console.warn('[Redis] Using in-memory cache fallback');
    redisClient = null;
    isInitializing = false;
    return null;
  }
}

/**
 * Get Redis client instance (lazy initialization)
 */
export async function getRedisClient(): Promise<RedisClientType | null> {
  if (!redisClient && !isInitializing) {
    await initializeRedis();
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
  const client = await getRedisClient();

  if (!client || !isConnected) {
    // Use in-memory cache fallback
    const expiresAt = Date.now() + ttlSeconds * 1000;
    inMemoryCache.set(key, { value, expiresAt });
    return false;
  }

  try {
    const serialized = JSON.stringify(value);
    await client.setEx(key, ttlSeconds, serialized);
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
  const client = await getRedisClient();

  if (!client || !isConnected) {
    // Check in-memory cache fallback
    const cached = inMemoryCache.get(key);
    if (cached) {
      if (cached.expiresAt > Date.now()) {
        return cached.value as T;
      } else {
        inMemoryCache.delete(key);
      }
    }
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
  const client = await getRedisClient();

  if (!client || !isConnected) {
    // Clear from in-memory cache
    if (inMemoryCache.has(key)) {
      inMemoryCache.delete(key);
      return true;
    }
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
  const client = await getRedisClient();

  if (!client || !isConnected) {
    // Clear matching keys from in-memory cache
    let deleted = 0;
    for (const key of inMemoryCache.keys()) {
      if (new RegExp(pattern).test(key)) {
        inMemoryCache.delete(key);
        deleted++;
      }
    }
    return deleted;
  }

  try {
    const keys = await client.keys(pattern);
    if (keys.length === 0) return 0;

    if (keys.length > 0) {
      await client.del(keys);
    }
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
  const client = await getRedisClient();

  if (!client || !isConnected) {
    return false;
  }

  try {
    await client.flushDb();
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
  const client = await getRedisClient();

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
  const client = await getRedisClient();

  if (!client || !isConnected) {
    return false;
  }

  try {
    const result = await client.expire(key, ttlSeconds);
    return result === true;
  } catch (error) {
    console.error('[Redis] Expire error:', error);
    return false;
  }
}

/**
 * Get time to live for key
 */
export async function redisTTL(key: string): Promise<number> {
  const client = await getRedisClient();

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
    await redisClient.disconnect();
    redisClient = null;
    isConnected = false;
    isInitializing = false;
  }
}

// Initialize only in production runtime, not during build
if (typeof window === 'undefined' && process.env.NODE_ENV === 'production') {
  // Production - initialize on import for better performance
  (async () => {
    const client = await initializeRedis();
    if (client) {
      console.log('[Redis] Initialized on startup');
    }
  })();
}

// For production, initialize on first use via lazy loading
export async function ensureRedisConnected(): Promise<void> {
  if (!redisClient && !isInitializing) {
    await initializeRedis();
  }
}
