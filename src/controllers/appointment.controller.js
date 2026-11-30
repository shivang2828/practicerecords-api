const appointments = require('../services/appointment.service');
const recordAudit = require('../services/audit.service');

async function book(req, res) {
  const appointment = await appointments.bookAppointment(req.clinicId, req.validated);
  await recordAudit(req.clinicId, 'book', 'appointment', appointment._id);
  res.status(201).json({ appointment });
}

async function list(req, res) {
  const { records, cacheHit } = await appointments.listAppointments(req.clinicId, req.validated);
  await recordAudit(req.clinicId, 'list', 'appointment');
  if (req.validated.startsAt) res.set('X-Cache', cacheHit ? 'HIT' : 'MISS');
  res.json({ count: records.length, appointments: records });
}

async function cancel(req, res) {
  const appointment = await appointments.cancelAppointment(req.clinicId, req.recordId);
  await recordAudit(req.clinicId, 'cancel', 'appointment', appointment._id);
  res.json({ appointment });
}

module.exports = { book, list, cancel };
