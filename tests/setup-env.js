const { createHash, randomBytes } = require('node:crypto');

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017';
process.env.REDIS_URL = process.env.TEST_REDIS_URL || 'redis://127.0.0.1:6379';
const clinics = ['sample-a', 'sample-b'].map(prefix => ({
  id: prefix + '-' + randomBytes(8).toString('hex'),
  key: randomBytes(32).toString('hex'),
}));
process.env.CLINIC_API_KEYS = clinics.map(({ id, key }) =>
  id + ':' + createHash('sha256').update(key).digest('hex')
).join(',');

module.exports = clinics;
