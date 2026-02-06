import Redis from 'ioredis';

// Type definitions for Redis module
export interface RedisConfig {
  url?: string;
  host: string;
  port: number;
  password?: string;
}

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

// Extend Redis client type
declare global {
  namespace NodeJS {
    interface Global {
      redis?: Redis;
    }
  }
}

export {};
