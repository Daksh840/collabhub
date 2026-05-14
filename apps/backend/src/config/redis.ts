import Redis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

// Create a singleton instance of the Redis client
export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
});

redis.on('error', (err) => {
  logger.error('Redis connection error', { error: err });
});

redis.on('connect', () => {
  logger.info('Connected to Redis successfully');
});
