const { AppError } = require('./errorHandler');

function readId(value, field = 'id') {
  if (typeof value !== 'string' || !/^[a-f0-9]{24}$/i.test(value)) {
    throw new AppError(400, field + ' must be a MongoDB ObjectId');
  }
  return value;
}

function readDay(value, field) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError(400, field + ' must be a date in YYYY-MM-DD format');
  }
  const date = new Date(value + 'T00:00:00Z');
  // JavaScript normalizes some invalid dates, such as February 30.
  if (isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new AppError(400, field + ' must be a valid calendar date');
  }
  return date;
}

function readText(value, field, max, allowEmpty = false) {
  if (typeof value !== 'string' || value.trim().length > max || (!allowEmpty && !value.trim())) {
    throw new AppError(400, field + ' must be a valid string of at most ' + max + ' characters');
  }
  return value.trim();
}

function readFields(value, allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new AppError(400, 'Expected an object');
  }
  if (Object.keys(value).some(field => !allowed.includes(field))) {
    throw new AppError(400, 'Unexpected field');
  }
  return value;
}

function validatePatient(req, _res, next) {
  const update = req.method === 'PATCH';
  const fields = ['name', 'dob', 'phone', 'notes', 'clinicId'];
  const body = readFields(req.body, update ? [...fields, 'archived'] : fields);
  if (update && !Object.keys(body).length) throw new AppError(400, 'Supply at least one field');

  const patient = {};
  if (!update || Object.hasOwn(body, 'name')) patient.name = readText(body.name, 'name', 120);
  if (!update || Object.hasOwn(body, 'dob')) {
    patient.dob = readDay(body.dob, 'dob');
    if (patient.dob > new Date()) throw new AppError(400, 'dob cannot be in the future');
  }
  if (!update || Object.hasOwn(body, 'phone')) {
    patient.phone = readText(body.phone, 'phone', 40);
    if (!/^\+?[\d(). -]+$/.test(patient.phone) || !/\d/.test(patient.phone)) {
      throw new AppError(400, 'phone must contain a phone number');
    }
  }
  if (Object.hasOwn(body, 'notes')) patient.notes = readText(body.notes, 'notes', 2000, true);
  if (Object.hasOwn(body, 'clinicId')) patient.clinicId = readText(body.clinicId, 'clinicId', 64);
  if (Object.hasOwn(body, 'archived')) {
    if (typeof body.archived !== 'boolean') throw new AppError(400, 'archived must be a boolean');
    patient.archived = body.archived;
  }
  req.validated = patient;
  next();
}

function validateId(req, _res, next) {
  req.recordId = readId(req.params.id);
  next();
}

module.exports = { readId, readDay, readText, readFields, validateId, validatePatient };
