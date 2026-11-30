const { createClient } = require('redis');
const config = require('./index');

// One shared client for the whole app. Redis is only a cache for the daily
// appointment list, so the API keeps working from MongoDB when it is down.
const redisClient = createClient({ url: config.redisUrl, disableOfflineQueue: true, socket: { connectTimeout: 1000 } });

// Without an 'error' listener, a Redis error would crash the Node process.
redisClient.on('error', () => {
  console.error('Redis connection error');
});

async function connectRedis() {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
  return redisClient;
}

async function disconnectRedis() {
  if (redisClient.isOpen) {
    redisClient.destroy();
  }
}

module.exports = { redisClient, connectRedis, disconnectRedis };
