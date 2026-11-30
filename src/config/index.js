require('dotenv').config({ quiet: true });

const { demoKeyDigest, readClinicKeys } = require('./clinicKeys');

// In production the public demo key must be switched on explicitly, so a
// deployment that forgets CLINIC_API_KEYS fails at startup instead of
// accepting a key that is printed in the README.
const demoAllowed = process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_KEY === 'true';
if (!process.env.CLINIC_API_KEYS && !demoAllowed) {
  throw new Error('CLINIC_API_KEYS is required in production (or set ALLOW_DEMO_KEY=true for the demo)');
}
const clinicKeys = readClinicKeys(process.env.CLINIC_API_KEYS || 'demo:' + demoKeyDigest);
if (clinicKeys.has(demoKeyDigest)) {
  console.warn('Public demo API key is enabled. Use synthetic data only.');
}

function required(name) {
  const value = process.env[name];
  if (!value) {
    // Fail at startup, not on the first request that needs the value.
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const config = {
  clinicKeys,
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  mongoUri: required('MONGO_URI'),
  redisUrl: required('REDIS_URL'),
};

module.exports = config;
