/**
 * In-memory query result caching with TTL support
 * Reduces database load by caching frequently accessed data
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

const cache = new Map<string, CacheEntry<any>>();

/**
 * Generate cache key from function name and arguments
 */
export function generateCacheKey(namespace: string, args?: any[]): string {
  const argString = args ? JSON.stringify(args) : '';
  return `${namespace}:${argString}`;
}

/**
 * Set cache value with TTL (Time To Live in milliseconds)
 * Default TTL: 5 minutes
 */
export function setCache<T>(key: string, data: T, ttlMs: number = 5 * 60 * 1000): void {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    ttl: ttlMs,
  });
}

/**
 * Get cache value if exists and not expired
 */
export function getCache<T>(key: string): T | null {
  const entry = cache.get(key);

  if (!entry) return null;

  const isExpired = Date.now() - entry.timestamp > entry.ttl;
  if (isExpired) {
    cache.delete(key);
    return null;
  }

  return entry.data as T;
}

/**
 * Clear specific cache entry
 */
export function clearCache(key: string): void {
  cache.delete(key);
}

/**
 * Clear all cache entries matching a pattern
 */
export function clearCachePattern(pattern: string): void {
  for (const key of cache.keys()) {
    if (key.includes(pattern)) {
      cache.delete(key);
    }
  }
}

/**
 * Clear entire cache
 */
export function clearAllCache(): void {
  cache.clear();
}

/**
 * Wrapper function for cached queries
 * Usage: const result = await cachedQuery('events', [eventId], () => fetchEvent(eventId), 10 * 60 * 1000);
 */
export async function cachedQuery<T>(
  namespace: string,
  args: any[],
  queryFn: () => Promise<T>,
  ttlMs: number = 5 * 60 * 1000
): Promise<T> {
  const cacheKey = generateCacheKey(namespace, args);

  // Check if cached
  const cached = getCache<T>(cacheKey);
  if (cached !== null) {
    return cached;
  }

  // Execute query and cache result
  const result = await queryFn();
  setCache(cacheKey, result, ttlMs);

  return result;
}

/**
 * Get cache statistics for debugging
 */
export function getCacheStats() {
  const stats = {
    totalEntries: cache.size,
    entries: Array.from(cache.entries()).map(([key, entry]) => ({
      key,
      age: Date.now() - entry.timestamp,
      ttl: entry.ttl,
      isExpired: Date.now() - entry.timestamp > entry.ttl,
    })),
  };
  return stats;
}
