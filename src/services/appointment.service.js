const Appointment = require('../models/appointment.model');
const { getPatient } = require('./patient.service');
const { AppError } = require('../middleware/errorHandler');
const cache = require('./appointmentCache.service');

async function bookAppointment(clinicId, fields) {
  const patient = await getPatient(clinicId, fields.patientId);
  if (patient.archived) throw new AppError(409, 'Patient is archived');

  await Appointment.init();
  let appointment;
  try {
    appointment = await Appointment.create({ ...fields, clinicId });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.doctor && err.keyPattern?.startsAt) {
      throw new AppError(409, 'Doctor is already booked at that time');
    }
    throw err;
  }
  await cache.invalidateDaily(clinicId, appointment.startsAt);
  return appointment;
}

async function listAppointments(clinicId, filter) {
  if (filter.patientId) await getPatient(clinicId, filter.patientId);

  // Only the daily list is cached. The validator allows date or patientId, never both.
  const day = filter.startsAt?.$gte.toISOString().slice(0, 10);
  const cached = day && await cache.readDaily(clinicId, day);
  if (cached) return { records: cached, cacheHit: true };

  const records = await Appointment.find({ ...filter, clinicId }).sort({ startsAt: 1, _id: 1 }).lean();
  if (day) await cache.storeDaily(clinicId, day, records);
  return { records, cacheHit: false };
}

async function cancelAppointment(clinicId, id) {
  const appointment = await Appointment.findOneAndUpdate(
    { clinicId, _id: id },
    { $set: { status: 'cancelled' } },
    { returnDocument: 'after' }
  );
  if (!appointment) throw new AppError(404, 'Appointment not found');
  await cache.invalidateDaily(clinicId, appointment.startsAt);
  return appointment;
}

module.exports = { bookAppointment, listAppointments, cancelAppointment };
