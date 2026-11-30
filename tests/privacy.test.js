const [clinicA, clinicB] = require('./setup-env');
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/app');
const { connectRedis, disconnectRedis } = require('../src/config/redis');
const Audit = require('../src/models/audit.model');

const app = request(createApp());
const sample = {
  name: 'Sample Patient Private', dob: '1990-01-15', phone: '202-555-0103',
  notes: 'Synthetic confidential note',
};

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: 'practicerecords_privacy_test_' + process.pid,
    serverSelectionTimeoutMS: 5000,
  });
  await connectRedis();
});

after(async () => {
  await disconnectRedis();
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

function as(clinic, method, path) {
  return app[method](path).set('X-API-Key', clinic.key);
}

async function patient(clinic) {
  const response = await as(clinic, 'post', '/patients').send(sample).expect(201);
  return response.body.patient._id;
}

function book(clinic, patientId, startsAt = '2030-06-10T10:00:00Z') {
  return as(clinic, 'post', '/appointments').send({ patientId, doctor: 'Dr. Synthetic', startsAt });
}

function daily(clinic, day = '2030-06-10') {
  return as(clinic, 'get', '/appointments').query({ date: day });
}

test('auth rejects missing, unknown and replaced demo keys; health is public', async () => {
  await app.get('/patients').expect(401);
  await app.get('/appointments').set('X-API-Key', 'unknown').expect(401);
  await app.get('/patients').set('X-API-Key', 'practicerecords-demo-key').expect(401);
  await as(clinicA, 'post', '/patients').send({ ...sample, clinicId: clinicB.id }).expect(400);
  await app.get('/health').expect(200, { status: 'ok', mongo: 'up', redis: 'up' });
});

test('a foreign patient or appointment is indistinguishable from a missing one', async () => {
  const patientId = await patient(clinicA);
  const otherPatient = await patient(clinicB);
  const appointmentId = (await book(clinicA, patientId).expect(201)).body.appointment._id;
  await book(clinicB, otherPatient).expect(201);
  const missing = new mongoose.Types.ObjectId().toHexString();

  for (const [method, foreignPath, missingPath, body] of [
    ['get', '/patients/' + patientId, '/patients/' + missing],
    ['patch', '/patients/' + patientId, '/patients/' + missing, { archived: true }],
    ['post', '/appointments/' + appointmentId + '/cancel', '/appointments/' + missing + '/cancel'],
    ['get', '/appointments?patientId=' + patientId, '/appointments?patientId=' + missing],
  ]) {
    const own = as(clinicB, method, foreignPath);
    const absent = as(clinicB, method, missingPath);
    if (body) {
      own.send(body);
      absent.send(body);
    }
    assert.deepEqual((await own.expect(404)).body, (await absent.expect(404)).body);
  }
  assert.deepEqual(
    (await book(clinicB, patientId).expect(404)).body,
    (await book(clinicB, missing).expect(404)).body
  );
  const { patients } = (await as(clinicB, 'get', '/patients').expect(200)).body;
  assert.ok(patients.some(record => record._id === otherPatient));
  assert.ok(patients.every(record => record.clinicId === clinicB.id));
  await as(clinicA, 'post', '/appointments/' + appointmentId + '/cancel').expect(200);
});

test('audits reads and writes with identifiers and time only', async () => {
  const id = await patient(clinicA);
  await as(clinicA, 'get', '/patients/' + id).expect(200);
  await as(clinicA, 'get', '/patients').expect(200);
  await as(clinicA, 'patch', '/patients/' + id).send({ notes: 'Synthetic change' }).expect(200);
  const booking = await book(clinicA, id, '2030-06-12T11:00:00Z').expect(201);
  const appointmentId = booking.body.appointment._id;
  await daily(clinicA, '2030-06-12').expect(200);
  await daily(clinicA, '2030-06-12').expect('X-Cache', 'HIT');
  await as(clinicA, 'post', '/appointments/' + appointmentId + '/cancel').expect(200);
  await as(clinicA, 'patch', '/patients/' + id).send({ archived: true }).expect(200);

  const events = await Audit.find({ clinicId: clinicA.id }).lean();
  const allowedFields = ['_id', 'action', 'clinicId', 'resourceId', 'resourceType', 'time'];
  for (const event of events) {
    assert.deepEqual(Object.keys(event).sort(), allowedFields);
    assert.ok(event.time instanceof Date);
  }
  const patientEvents = events.filter(e => String(e.resourceId) === id);
  assert.deepEqual(patientEvents.map(e => e.action).sort(), ['archive', 'create', 'read', 'update']);
  const appointmentEvents = events.filter(e => String(e.resourceId) === appointmentId);
  assert.deepEqual(appointmentEvents.map(e => e.action).sort(), ['book', 'cancel']);
  assert.ok(events.filter(e => e.resourceId === null && e.action === 'list').length >= 3);
  for (const value of [...Object.values(sample), 'Synthetic change', 'Dr. Synthetic']) {
    assert.ok(!JSON.stringify(events).includes(value));
  }
});

test('daily cache isolates clinics, invalidates on booking and cancellation, and stays optional', async () => {
  const day = '2030-06-13';
  const id = await patient(clinicA);
  await daily(clinicA, day).expect('X-Cache', 'MISS');
  await daily(clinicA, day).expect('X-Cache', 'HIT');
  await daily(clinicB, day).expect('X-Cache', 'MISS');
  await daily(clinicA, '2030-06-14').expect('X-Cache', 'MISS');
  const booking = await book(clinicA, id, day + 'T10:00:00Z').expect(201);
  const appointmentId = booking.body.appointment._id;
  assert.equal((await daily(clinicA, day).expect('X-Cache', 'MISS')).body.count, 1);
  assert.equal((await daily(clinicB, day).expect('X-Cache', 'HIT')).body.count, 0);
  await daily(clinicA, '2030-06-14').expect('X-Cache', 'HIT');
  await daily(clinicA, day).expect('X-Cache', 'HIT');
  await as(clinicA, 'post', '/appointments/' + appointmentId + '/cancel').expect(200);
  const refreshed = await daily(clinicA, day).expect('X-Cache', 'MISS');
  assert.equal(refreshed.body.appointments[0].status, 'cancelled');

  await disconnectRedis();
  await app.get('/health').expect(200, { status: 'degraded', mongo: 'up', redis: 'down' });
  const fallback = await daily(clinicA, day).expect('X-Cache', 'MISS');
  assert.deepEqual(fallback.body, refreshed.body);
  await book(clinicA, id, day + 'T10:00:00Z').expect(201);
});

test('public health returns 503 when Mongo is disconnected', async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await app.get('/health').expect(503, { status: 'down', mongo: 'down', redis: 'down' });
});
