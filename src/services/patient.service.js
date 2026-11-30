const Patient = require('../models/patient.model');
const { AppError } = require('../middleware/errorHandler');

async function createPatient(fields) {
  return Patient.create(fields);
}

async function listPatients() {
  // Archived records stay addressable by ID for appointment history.
  return Patient.find({ archived: { $ne: true } }).sort({ createdAt: -1, _id: -1 });
}

async function getPatient(id) {
  const patient = await Patient.findById(id);
  if (!patient) throw new AppError(404, 'Patient not found');
  return patient;
}

async function updatePatient(id, fields) {
  const patient = await Patient.findByIdAndUpdate(id, { $set: fields }, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!patient) throw new AppError(404, 'Patient not found');
  return patient;
}

module.exports = { createPatient, listPatients, getPatient, updatePatient };
