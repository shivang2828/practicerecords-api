const patients = require('../services/patient.service');

async function create(req, res) {
  res.status(201).json({ patient: await patients.createPatient(req.validated) });
}

async function list(_req, res) {
  const records = await patients.listPatients();
  res.json({ count: records.length, patients: records });
}

async function get(req, res) {
  res.json({ patient: await patients.getPatient(req.recordId) });
}

async function update(req, res) {
  res.json({ patient: await patients.updatePatient(req.recordId, req.validated) });
}

module.exports = { create, list, get, update };
