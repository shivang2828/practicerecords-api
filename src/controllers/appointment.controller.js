const appointments = require('../services/appointment.service');

async function book(req, res) {
  res.status(201).json({ appointment: await appointments.bookAppointment(req.validated) });
}

async function list(req, res) {
  const records = await appointments.listAppointments(req.validated);
  res.json({ count: records.length, appointments: records });
}

async function cancel(req, res) {
  res.json({ appointment: await appointments.cancelAppointment(req.recordId) });
}

module.exports = { book, list, cancel };
