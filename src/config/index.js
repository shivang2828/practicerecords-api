require('dotenv').config({ quiet: true });

const { demoKeyDigest, readClinicKeys } = require('./clinicKeys');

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
