const patients = require('../services/patient.service');
const recordAudit = require('../services/audit.service');

async function create(req, res) {
  const patient = await patients.createPatient(req.clinicId, req.validated);
  await recordAudit(req.clinicId, 'create', 'patient', patient._id);
  res.status(201).json({ patient });
}

async function list(req, res) {
  const records = await patients.listPatients(req.clinicId);
  await recordAudit(req.clinicId, 'list', 'patient');
  res.json({ count: records.length, patients: records });
}

async function get(req, res) {
  const patient = await patients.getPatient(req.clinicId, req.recordId);
  await recordAudit(req.clinicId, 'read', 'patient', patient._id);
  res.json({ patient });
}

async function update(req, res) {
  const patient = await patients.updatePatient(req.clinicId, req.recordId, req.validated);
  const action = req.validated.archived === true ? 'archive' : 'update';
  await recordAudit(req.clinicId, action, 'patient', patient._id);
  res.json({ patient });
}

module.exports = { create, list, get, update };
