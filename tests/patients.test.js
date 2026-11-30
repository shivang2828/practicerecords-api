const [clinic] = require('./setup-env');
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/app');

const app = request(createApp());
const syntheticPatient = { name: 'Sample Patient One', dob: '1995-04-12', phone: '202-555-0101' };

before(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017', {
    dbName: 'practicerecords_patients_test_' + process.pid,
    serverSelectionTimeoutMS: 5000,
  });
});

after(async () => {
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('creates, lists, reads, updates and archives a synthetic patient', async () => {
  const created = await app.post('/patients').set('X-API-Key', clinic.key).send(syntheticPatient).expect(201);
  const { _id, archived } = created.body.patient;
  assert.equal(archived, false);
  assert.equal((await app.get('/patients').set('X-API-Key', clinic.key).expect(200)).body.count, 1);

  const update = await app.patch('/patients/' + _id).set('X-API-Key', clinic.key).send({ notes: 'Synthetic note' }).expect(200);
  assert.equal(update.body.patient.notes, 'Synthetic note');
  await app.patch('/patients/' + _id).set('X-API-Key', clinic.key).send({ archived: true }).expect(200);

  assert.equal((await app.get('/patients').set('X-API-Key', clinic.key).expect(200)).body.count, 0);
  assert.equal((await app.get('/patients/' + _id).set('X-API-Key', clinic.key).expect(200)).body.patient.archived, true);
  await app.delete('/patients/' + _id).set('X-API-Key', clinic.key).expect(404);
});

test('rejects invalid input and reports unknown patients', async () => {
  await app.post('/patients').set('X-API-Key', clinic.key).send({ ...syntheticPatient, dob: '2025-02-30' }).expect(400);
  await app.post('/patients').set('X-API-Key', clinic.key).send({ ...syntheticPatient, phone: 'abc' }).expect(400);
  await app.post('/patients').set('X-API-Key', clinic.key).send({ ...syntheticPatient, archived: true }).expect(400);
  await app.get('/patients/invalid').set('X-API-Key', clinic.key).expect(400);
  const unknown = new mongoose.Types.ObjectId().toHexString();
  await app.get('/patients/' + unknown).set('X-API-Key', clinic.key).expect(404);
  await app.patch('/patients/' + unknown).set('X-API-Key', clinic.key).send({ archived: 'true' }).expect(400);
  await app.patch('/patients/' + unknown).set('X-API-Key', clinic.key).send({ name: 'Synthetic name' }).expect(404);
});
