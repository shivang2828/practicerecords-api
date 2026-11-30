const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

// src/config reads the environment when it is first required, so each case
// loads it in a fresh Node process with its own environment.
function loadConfig(env) {
  return spawnSync(process.execPath, ['-e', "require('./src/config')"], {
    cwd: path.join(__dirname, '..'),
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH,
      // Set explicitly, even when empty, so values in a local .env cannot leak in.
      CLINIC_API_KEYS: '',
      ALLOW_DEMO_KEY: '',
      MONGO_URI: 'mongodb://127.0.0.1:27017/unused',
      REDIS_URL: 'redis://127.0.0.1:6379',
      ...env,
    },
  });
}

test('production refuses the public demo key unless it is switched on', () => {
  const refused = loadConfig({ NODE_ENV: 'production' });
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, /CLINIC_API_KEYS is required in production/);

  const optedIn = loadConfig({ NODE_ENV: 'production', ALLOW_DEMO_KEY: 'true' });
  assert.equal(optedIn.status, 0, optedIn.stderr);
  assert.match(optedIn.stderr, /Public demo API key is enabled/);
});

test('development allows the demo key and production accepts configured keys', () => {
  assert.equal(loadConfig({ NODE_ENV: 'development' }).status, 0);
  const digest = 'a'.repeat(64);
  const configured = loadConfig({ NODE_ENV: 'production', CLINIC_API_KEYS: 'sample-clinic:' + digest });
  assert.equal(configured.status, 0, configured.stderr);
  assert.doesNotMatch(configured.stderr, /demo/);
});
