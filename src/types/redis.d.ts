import { RedisClientType } from 'redis';

// Type definitions for Redis module
export interface RedisConfig {
  host: string;
  port: number;
  username: string;
  password: string;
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
      redis?: RedisClientType;
    }
  }
}

export {};
