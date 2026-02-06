/**
 * Distributed caching with Redis + in-memory fallback
 * Reduces database load by caching frequently accessed data
 * Supports multi-instance deployments via Redis
 */

import { redisGet, redisSet, redisDel, redisDelPattern, isRedisConnected } from './redis';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

// In-memory fallback cache
const memoryCache = new Map<string, CacheEntry<any>>();

/**
 * Generate cache key from function name and arguments
 */
export function generateCacheKey(namespace: string, args?: any[]): string {
  const argString = args ? JSON.stringify(args) : '';
  return `cache:${namespace}:${argString}`;
}

/**
 * Set cache value with TTL (Time To Live)
 * Tries Redis first, falls back to in-memory
 * Default TTL: 5 minutes
 */
export async function setCache<T>(
  key: string,
  data: T,
  ttlMs: number = 5 * 60 * 1000
): Promise<void> {
  const ttlSeconds = Math.ceil(ttlMs / 1000);

  // Try Redis first
  if (isRedisConnected()) {
    try {
      await redisSet(key, data, ttlSeconds);
      return;
    } catch (error) {
      console.warn('[Cache] Redis set failed, using memory:', error);
    }
  }

  // Fallback to in-memory
  memoryCache.set(key, {
    data,
    timestamp: Date.now(),
    ttl: ttlMs,
  });
}

/**
 * Get cache value if exists and not expired
 * Tries Redis first, falls back to in-memory
 */
export async function getCache<T>(key: string): Promise<T | null> {
  // Try Redis first
  if (isRedisConnected()) {
    try {
      const cached = await redisGet<T>(key);
      if (cached !== null) {
        return cached;
      }
    } catch (error) {
      console.warn('[Cache] Redis get failed, checking memory:', error);
    }
  }

  // Fallback to in-memory
  const entry = memoryCache.get(key);

  if (!entry) return null;

  const isExpired = Date.now() - entry.timestamp > entry.ttl;
  if (isExpired) {
    memoryCache.delete(key);
    return null;
  }

  return entry.data as T;
}

/**
 * Clear specific cache entry
 * Clears from both Redis and memory
 */
export async function clearCache(key: string): Promise<void> {
  if (isRedisConnected()) {
    try {
      await redisDel(key);
    } catch (error) {
      console.warn('[Cache] Redis delete failed:', error);
    }
  }

  memoryCache.delete(key);
}

/**
 * Clear all cache entries matching a pattern
 * Clears from both Redis and memory
 */
export async function clearCachePattern(pattern: string): Promise<void> {
  if (isRedisConnected()) {
    try {
      await redisDelPattern(pattern);
    } catch (error) {
      console.warn('[Cache] Redis pattern delete failed:', error);
    }
  }

  for (const key of memoryCache.keys()) {
    if (key.includes(pattern)) {
      memoryCache.delete(key);
    }
  }
}

/**
 * Clear entire cache
 */
export async function clearAllCache(): Promise<void> {
  if (isRedisConnected()) {
    try {
      await redisDelPattern('cache:*');
    } catch (error) {
      console.warn('[Cache] Redis pattern delete failed:', error);
    }
  }

  memoryCache.clear();
}

/**
 * Wrapper function for cached queries with automatic TTL management
 * Usage: const result = await cachedQuery('events', [eventId], () => fetchEvent(eventId), 10 * 60 * 1000);
 *
 * @param namespace - Cache namespace for organization
 * @param args - Arguments to hash for the cache key
 * @param queryFn - Async function to execute if cache miss
 * @param ttlMs - Time to live in milliseconds (default: 5 minutes)
 * @returns Cached or fresh result
 */
export async function cachedQuery<T>(
  namespace: string,
  args: any[],
  queryFn: () => Promise<T>,
  ttlMs: number = 5 * 60 * 1000
): Promise<T> {
  const cacheKey = generateCacheKey(namespace, args);

  // Check if cached
  const cached = await getCache<T>(cacheKey);
  if (cached !== null) {
    return cached;
  }

  // Execute query and cache result
  const result = await queryFn();
  await setCache(cacheKey, result, ttlMs);

  return result;
}

/**
 * Get cache statistics for debugging
 */
export function getCacheStats() {
  const stats = {
    totalEntries: memoryCache.size,
    entries: Array.from(memoryCache.entries()).map(([key, entry]) => ({
      key,
      age: Date.now() - entry.timestamp,
      ttl: entry.ttl,
      isExpired: Date.now() - entry.timestamp > entry.ttl,
    })),
    redis: isRedisConnected(),
  };
  return stats;
}
