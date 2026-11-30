const config = require('./config');
const { createApp } = require('./app');
const { connectMongo, disconnectMongo } = require('./config/db');
const { connectRedis, disconnectRedis } = require('./config/redis');

async function start() {
  await connectMongo();
  // Create the indexes the models declare (for example the index that stops
  // double-booking) before taking traffic.
  await require('mongoose').connection.syncIndexes();
  console.log('Connected to MongoDB');

  // Not awaited on purpose. If Redis is down, the client keeps retrying in the
  // background, and awaiting it would stop the API from ever starting.
  connectRedis()
    .then(() => console.log('Connected to Redis'))
    .catch((err) => console.error('Could not connect to Redis:', err.message));

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`practicerecords-api listening on port ${config.port}`);
  });

  // Docker sends SIGTERM on `docker compose down`. Stop taking new requests,
  // let in-flight ones finish, then close the database connections.
  function shutdown(signal) {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await Promise.allSettled([disconnectMongo(), disconnectRedis()]);
      process.exit(0);
    });
    // If something hangs, do not wait forever.
    setTimeout(() => process.exit(1), 10000).unref();
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
