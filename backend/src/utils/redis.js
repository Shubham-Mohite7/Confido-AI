const { createClient } = require('redis');
const logger = require('../config/logger');

let redisClient = null;

const getRedisClient = () => {
    if (!redisClient) {
        redisClient = createClient({
            url: process.env.REDIS_URL || 'redis://localhost:6379'
        });

        redisClient.on('error', (err) => logger.error('Redis Client Error', err));
        redisClient.on('connect', () => logger.info('Redis Client Connected'));
        redisClient.on('reconnecting', () => logger.info('Redis Client Reconnecting'));
        redisClient.on('ready', () => logger.info('Redis Client Ready'));

        // Connect but don't await blocking here, handle connection asynchronously
        redisClient.connect().catch(err => {
            logger.error('Redis initial connection error:', err);
        });
    }

    return redisClient;
};

/**
 * Cache wrapper for simple get/set functionality
 * @param {string} key Redis key
 * @param {Function} fetcher Async function returning data to cache if missing
 * @param {number} ttl Time to live in seconds
 */
const getOrSetCache = async (key, fetcher, ttl = 3600) => {
    const client = getRedisClient();
    if (!client.isReady) {
        // If Redis is not ready, just bypass and run the fetcher
        return await fetcher();
    }

    try {
        const cachedData = await client.get(key);
        if (cachedData) {
            return JSON.parse(cachedData);
        }

        const freshData = await fetcher();
        await client.setEx(key, ttl, JSON.stringify(freshData));
        return freshData;
    } catch (err) {
        logger.error(`Redis cache error for key ${key}:`, err);
        // Fallback to fetcher if Redis errors out
        return await fetcher();
    }
};

module.exports = {
    getRedisClient,
    getOrSetCache
};
