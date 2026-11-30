const { createClient } = require('redis');
const config = require('./index');

// One shared client for the whole app. Redis will only be a cache here
// (step 5), so the API must keep working from MongoDB when it is down.
const redisClient = createClient({ url: config.redisUrl });

// Without an 'error' listener, a Redis error would crash the Node process.
redisClient.on('error', (err) => {
  console.error('Redis error:', err.message);
});

async function connectRedis() {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
  return redisClient;
}

async function disconnectRedis() {
  if (redisClient.isOpen) {
    await redisClient.quit();
  }
}

module.exports = { redisClient, connectRedis, disconnectRedis };
