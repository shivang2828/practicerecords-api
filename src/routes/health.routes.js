const { Router } = require('express');
const { connection } = require('mongoose');
const { redisClient } = require('../config/redis');

const router = Router();
router.get('/', async (_req, res) => {
  let mongo = 'down';
  if (connection.readyState === 1) {
    try {
      await connection.db.command({ ping: 1 }, { timeoutMS: 1000 });
      mongo = 'up';
    } catch {
      // Readiness can change before Mongoose's connection state does.
    }
  }
  const redis = redisClient.isReady ? 'up' : 'down';
  const status = mongo === 'down' ? 'down' : redis === 'down' ? 'degraded' : 'ok';
  res.status(mongo === 'up' ? 200 : 503).json({ status, mongo, redis });
});

module.exports = router;
