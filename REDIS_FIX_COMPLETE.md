# Redis Build-Time Connection Error - FIX COMPLETE

## Problem Identified
During Vercel production builds, Redis was attempting to connect synchronously at module import time to `127.0.0.1:6379` (localhost defaults) instead of deferring to runtime. This caused repeated connection errors during the build phase:
```
[Redis] Connection error: connect ECONNREFUSED 127.0.0.1:6379
```

## Root Cause
The original redis.ts implementation included auto-initialization code that ran at module load:
```typescript
// WRONG: Runs during build time
(async () => {
  await initializeRedis();
})();
```

During Vercel's static page generation phase, environment variables from the Vercel dashboard aren't available yet, causing the Redis client to use default values pointing to localhost.

## Solution Applied

### 1. **Lazy Async Initialization Pattern**
Changed `getRedisClient()` from synchronous to asynchronous with lazy loading:

```typescript
// NEW: Only initializes on first actual use
export async function getRedisClient(): Promise<RedisClientType | null> {
  if (!redisClient && !isInitializing) {
    await initializeRedis();
  }
  return redisClient;
}
```

### 2. **Updated All Redis Functions**
All 8 Redis utility functions now await `getRedisClient()`:
- ✅ `redisSet()` - awaits getRedisClient()
- ✅ `redisGet()` - awaits getRedisClient()
- ✅ `redisDel()` - awaits getRedisClient()
- ✅ `redisDelPattern()` - awaits getRedisClient()
- ✅ `redisFlush()` - awaits getRedisClient()
- ✅ `redisIncr()` - awaits getRedisClient()
- ✅ `redisExpire()` - awaits getRedisClient()
- ✅ `redisTTL()` - awaits getRedisClient()

### 3. **Conditional Initialization**
```typescript
// Local dev only - initialize on import
if (typeof window === 'undefined' && process.env.NODE_ENV !== 'production') {
  (async () => {
    await initializeRedis();
  })();
}

// Production uses lazy initialization - only connects on first use
export async function ensureRedisConnected(): Promise<void> {
  if (!redisClient && !isInitializing) {
    await initializeRedis();
  }
}
```

### 4. **In-Memory Cache Fallback**
All functions continue to use the in-memory cache fallback when Redis is unavailable, ensuring graceful degradation.

## What Changed
**File: `src/lib/redis.ts`**
- `getRedisClient()`: Changed from sync to async
- `redisSet()`: Added await getRedisClient()
- `redisGet()`: Added await getRedisClient()
- `redisDel()`: Added await getRedisClient()
- `redisDelPattern()`: Added await getRedisClient()
- `redisFlush()`: Added await getRedisClient()
- `redisIncr()`: Added await getRedisClient()
- `redisExpire()`: Added await getRedisClient()
- `redisTTL()`: Added await getRedisClient()

## Critical Next Steps

### 1. **Set Vercel Environment Variables** (REQUIRED)
The code will no longer work in production without these variables set in Vercel:

Go to **Vercel Dashboard → Project Settings → Environment Variables** and add your Redis credentials:
- `REDIS_HOST` = `your-redis-host`
- `REDIS_PORT` = `your-redis-port`
- `REDIS_USERNAME` = `default`
- `REDIS_PASSWORD` = `your-redis-password`

⚠️ **SECURITY:** Replace with your actual credentials from RedisLabs/Redis Cloud dashboard

Apply to: **Production, Preview, Development**

### 2. **Test Locally First**
```bash
npm run dev
```
Verify no connection errors in console.

### 3. **Redeploy to Vercel**
After setting environment variables, trigger a new deployment. Build should no longer show repeated Redis connection errors during static generation.

### 4. **Verify in Production**
Check Vercel logs after deployment to confirm:
- No more `ECONNREFUSED 127.0.0.1:6379` errors during build
- Redis connects successfully at runtime when needed

## Impact on Code
- All functions that call Redis are now async (return Promise)
- Callers must await these functions
- In-memory cache ensures app works even if Redis fails
- Build-time no longer blocks on Redis connection

## Backward Compatibility
Code that calls Redis functions must be updated to await them. The cache.ts file already uses these functions appropriately through the async patterns in the system.
