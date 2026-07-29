const Redis = require('ioredis');
const config = require('../config');

let redis = null;

/**
 * Initialize Redis connection.
 * Falls back to a no-op cache if REDIS_URL is not configured.
 */
function getClient() {
  if (!redis && config.redis.url) {
    redis = new Redis(config.redis.url, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        if (times > 3) return null; // stop retrying
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true,
    });

    redis.on('error', (err) => {
      // eslint-disable-next-line no-console
      console.error('[Cache] Redis error:', err.message);
    });

    redis.on('connect', () => {
      // eslint-disable-next-line no-console
      console.log('[Cache] Redis connected');
    });
  }

  return redis;
}

/**
 * Get a cached value by key.
 * @param {string} key
 * @returns {Promise<any|null>}
 */
async function get(key) {
  const client = getClient();
  if (!client) return null;

  try {
    const raw = await client.get(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Set a cached value with optional TTL.
 * @param {string} key
 * @param {any} value
 * @param {number} ttlSeconds - Time to live in seconds (default 300 = 5 min)
 */
async function set(key, value, ttlSeconds = 300) {
  const client = getClient();
  if (!client) return;

  try {
    const serialized = JSON.stringify(value);
    if (ttlSeconds > 0) {
      await client.setex(key, ttlSeconds, serialized);
    } else {
      await client.set(key, serialized);
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[Cache] Set error:', err.message);
  }
}

/**
 * Delete a key from cache.
 * @param {string} key
 */
async function del(key) {
  const client = getClient();
  if (!client) return;

  try {
    await client.del(key);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[Cache] Del error:', err.message);
  }
}

/**
 * Clear all keys matching a pattern.
 * @param {string} pattern - e.g., "events:*"
 */
async function clearPattern(pattern) {
  const client = getClient();
  if (!client) return;

  try {
    const stream = client.scanStream({ match: pattern, count: 100 });
    const pipeline = client.pipeline();

    stream.on('data', (keys) => {
      if (keys.length) {
        keys.forEach((key) => pipeline.del(key));
      }
    });

    await new Promise((resolve, reject) => {
      stream.on('end', resolve);
      stream.on('error', reject);
    });

    await pipeline.exec();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[Cache] Clear pattern error:', err.message);
  }
}

/**
 * Ping Redis to check connectivity.
 * @returns {Promise<boolean>}
 */
async function ping() {
  const client = getClient();
  if (!client) return false;

  try {
    const result = await client.ping();
    return result === 'PONG';
  } catch {
    return false;
  }
}

/**
 * Gracefully close the Redis connection.
 */
async function close() {
  if (redis) {
    await redis.quit();
    redis = null;
    // eslint-disable-next-line no-console
    console.log('[Cache] Redis connection closed');
  }
}

module.exports = {
  getClient,
  get,
  set,
  del,
  clearPattern,
  ping,
  close,
};

