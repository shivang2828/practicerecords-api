const Appointment = require('../models/appointment.model');
const { getPatient } = require('./patient.service');
const { AppError } = require('../middleware/errorHandler');

async function bookAppointment(fields) {
  const patient = await getPatient(fields.patientId);
  if (patient.archived) throw new AppError(409, 'Patient is archived');

  // Do not accept a booking before the unique index is ready.
  await Appointment.init();
  try {
    return await Appointment.create({ ...fields, clinicId: patient.clinicId });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.doctor && err.keyPattern?.startsAt) {
      throw new AppError(409, 'Doctor is already booked at that time');
    }
    throw err;
  }
}

async function listAppointments(filter) {
  return Appointment.find(filter).sort({ startsAt: 1, _id: 1 });
}

async function cancelAppointment(id) {
  const appointment = await Appointment.findByIdAndUpdate(
    id,
    { $set: { status: 'cancelled' } },
    { returnDocument: 'after' }
  );
  if (!appointment) throw new AppError(404, 'Appointment not found');
  return appointment;
}

module.exports = { bookAppointment, listAppointments, cancelAppointment };
