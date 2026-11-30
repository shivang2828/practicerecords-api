const { randomUUID } = require('node:crypto');
const { redisClient } = require('../config/redis');

const CACHE_SECONDS = 30;

function versionKey(clinicId, day) {
  return 'appointments:v1:' + clinicId + ':' + day;
}

async function tryRedis(operation) {
  if (!redisClient.isReady) return null;
  let timer;
  try {
    // An unresponsive cache should not delay the MongoDB fallback indefinitely.
    return await Promise.race([
      operation(redisClient),
      new Promise(resolve => { timer = setTimeout(() => resolve(null), 500); }),
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function getDailyKey(clinicId, day) {
  const key = versionKey(clinicId, day);
  const version = await tryRedis(async client => (await client.get(key)) || 'initial');
  return version ? key + ':data:' + version : null;
}

function readDaily(key) {
  return tryRedis(async client => JSON.parse(await client.get(key)));
}

function storeDaily(key, records) {
  return tryRedis(client => client.set(key, JSON.stringify(records), { EX: CACHE_SECONDS }));
}

function invalidateDaily(clinicId, startsAt) {
  const day = startsAt.toISOString().slice(0, 10);
  // Readers already fetching the old snapshot can only refill its old key.
  return tryRedis(client => client.set(versionKey(clinicId, day), randomUUID(), { EX: CACHE_SECONDS * 2 }));
}

module.exports = { getDailyKey, readDaily, storeDaily, invalidateDaily };
