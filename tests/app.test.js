require('./setup-env');
// Tests for the shared pieces from step 1: JSON parsing, 404s and the
// central error handler. They need no database.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../src/app');

const app = createApp();

test('unknown route returns a 404 JSON error without the query string', async () => {
  const res = await request(app).get('/nope?name=Sample%20Patient');
  assert.equal(res.status, 404);
  assert.equal(res.body.error.message, 'Route not found: GET /nope');
});

test('malformed JSON returns 400', async () => {
  const res = await request(app)
    .post('/nope')
    .set('Content-Type', 'application/json')
    .send('{"name": ');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.message, 'Request body is not valid JSON');
});

test('a body over 100kb returns 413', async () => {
  const res = await request(app)
    .post('/nope')
    .set('Content-Type', 'application/json')
    .send(JSON.stringify({ notes: 'x'.repeat(110 * 1024) }));
  assert.equal(res.status, 413);
});

test('the X-Powered-By header is not sent', async () => {
  const res = await request(app).get('/nope');
  assert.equal(res.headers['x-powered-by'], undefined);
});

test('unexpected errors never log or expose request or driver values', async (t) => {
  const express = require('express');
  const { errorHandler } = require('../src/middleware/errorHandler');
  const failingApp = express();
  failingApp.use(express.json());
  failingApp.post('/test', () => { throw new Error('Synthetic driver field value'); });
  failingApp.use(errorHandler);

  const log = t.mock.method(console, 'error', () => {});
  await request(failingApp).post('/test?patient=Sample').send({ notes: 'Synthetic note' })
    .expect(500, { error: { message: 'Internal server error' } });
  assert.deepEqual(log.mock.calls.map(call => call.arguments), [
    ['Unexpected request error', { method: 'POST', path: '/test', status: 500 }],
  ]);
});
