const Patient = require('../models/patient.model');
const { AppError } = require('../middleware/errorHandler');

function createPatient(clinicId, fields) {
  return Patient.create({ ...fields, clinicId });
}

function listPatients(clinicId) {
  // Archived records stay addressable by ID for appointment history.
  return Patient.find({ clinicId, archived: { $ne: true } }).sort({ createdAt: -1, _id: -1 });
}

async function getPatient(clinicId, id) {
  const patient = await Patient.findOne({ clinicId, _id: id });
  if (!patient) throw new AppError(404, 'Patient not found');
  return patient;
}

async function updatePatient(clinicId, id, fields) {
  const patient = await Patient.findOneAndUpdate({ clinicId, _id: id }, { $set: fields }, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!patient) throw new AppError(404, 'Patient not found');
  return patient;
}

module.exports = { createPatient, listPatients, getPatient, updatePatient };
