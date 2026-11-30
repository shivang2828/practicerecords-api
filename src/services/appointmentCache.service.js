const { redisClient } = require('../config/redis');

const CACHE_SECONDS = 30;
const TIMEOUT_MS = 500;

// One key per clinic and day, so clinics never share cached lists.
function dailyKey(clinicId, day) {
  return 'appointments:' + clinicId + ':' + day;
}

// Redis is only a cache: if it is down, slow or failing, return null and let
// the caller use MongoDB instead.
async function tryRedis(operation) {
  if (!redisClient.isReady) return null;
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), TIMEOUT_MS);
  });
  try {
    return await Promise.race([operation(redisClient), timeout]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function readDaily(clinicId, day) {
  const json = await tryRedis((client) => client.get(dailyKey(clinicId, day)));
  return json ? JSON.parse(json) : null;
}

function storeDaily(clinicId, day, records) {
  return tryRedis((client) =>
    client.set(dailyKey(clinicId, day), JSON.stringify(records), { EX: CACHE_SECONDS })
  );
}

// Booking or cancelling changes that day's list, so delete the cached copy.
// The 30-second expiry caps how long a stale copy can survive if this fails.
function invalidateDaily(clinicId, startsAt) {
  const day = startsAt.toISOString().slice(0, 10);
  return tryRedis((client) => client.del(dailyKey(clinicId, day)));
}

module.exports = { readDaily, storeDaily, invalidateDaily };
