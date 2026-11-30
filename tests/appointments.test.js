const [clinic] = require('./setup-env');
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { createClient } = require('redis');
const request = require('supertest');
const { createApp } = require('../src/app');

const app = request(createApp());
const redis = createClient({
  url: process.env.TEST_REDIS_URL || 'redis://127.0.0.1:6379',
  socket: { connectTimeout: 5000, reconnectStrategy: false },
});
const syntheticPatient = { name: 'Sample Patient Two', dob: '1990-02-14', phone: '202-555-0102' };

before(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017', {
    dbName: 'practicerecords_appointments_test_' + process.pid,
    serverSelectionTimeoutMS: 5000,
  });
  // The stack uses Redis, but steps 2 and 3 keep appointment state in MongoDB.
  await redis.connect();
  assert.equal(await redis.ping(), 'PONG');
});

after(async () => {
  if (redis.isOpen) await redis.quit();
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

async function patientId() {
  const response = await app.post('/patients').set('X-API-Key', clinic.key).send(syntheticPatient).expect(201);
  return response.body.patient._id;
}

test('one concurrent booking wins and cancelling releases the slot', async () => {
  const id = await patientId();
  const booking = { patientId: id, doctor: 'Dr. Sample', startsAt: '2030-05-20T10:00:00Z' };
  const results = await Promise.all([
    app.post('/appointments').set('X-API-Key', clinic.key).send(booking),
    app.post('/appointments').set('X-API-Key', clinic.key).send({ ...booking, doctor: ' dr.  sample ', startsAt: '2030-05-20T15:30:00+05:30' }),
  ]);

  assert.deepEqual(results.map(response => response.status).sort(), [201, 409]);
  const winner = results.find(response => response.status === 201).body.appointment;
  assert.equal(winner.clinicId, clinic.id);
  const active = await app.get('/appointments').set('X-API-Key', clinic.key).query({ patientId: id }).expect(200);
  assert.equal(active.body.count, 1);

  const path = '/appointments/' + winner._id + '/cancel';
  assert.equal((await app.post(path).set('X-API-Key', clinic.key).expect(200)).body.appointment.status, 'cancelled');
  await app.post(path).set('X-API-Key', clinic.key).expect(200);
  await app.post('/appointments').set('X-API-Key', clinic.key).send(booking).expect(201);
  const day = await app.get('/appointments').set('X-API-Key', clinic.key).query({ date: '2030-05-20' }).expect(200);
  assert.equal(day.body.count, 2);
  const previous = await app.get('/appointments').set('X-API-Key', clinic.key).query({ date: '2030-05-19' }).expect(200);
  assert.equal(previous.body.count, 0);
});

test('rejects unknown or archived patients and invalid appointment input', async () => {
  const id = await patientId();
  await app.patch('/patients/' + id).set('X-API-Key', clinic.key).send({ archived: true }).expect(200);
  const booking = { patientId: id, doctor: 'Dr. Another Sample', startsAt: '2030-05-20T00:00:00Z' };
  await app.post('/appointments').set('X-API-Key', clinic.key).send(booking).expect(409);
  const unknown = new mongoose.Types.ObjectId().toHexString();
  await app.post('/appointments').set('X-API-Key', clinic.key).send({ ...booking, patientId: unknown }).expect(404);
  await app.post('/appointments').set('X-API-Key', clinic.key).send({ ...booking, startsAt: '2030-02-30T00:00:00Z' }).expect(400);
  await app.post('/appointments').set('X-API-Key', clinic.key).send({ ...booking, status: 'cancelled' }).expect(400);
  await app.get('/appointments').set('X-API-Key', clinic.key).expect(400);
  await app.get('/appointments').set('X-API-Key', clinic.key).query({ date: '2030-05-20', patientId: id }).expect(400);
  await app.post('/appointments/' + unknown + '/cancel').set('X-API-Key', clinic.key).expect(404);
});
