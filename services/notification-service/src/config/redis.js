const Redis = require('ioredis');

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: 3,
});

redis.on('connect', () => console.log('[notification-service] Connected to Redis'));
redis.on('error', (err) => console.error('[notification-service] Redis error:', err.message));

module.exports = redis;
