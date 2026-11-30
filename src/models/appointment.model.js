const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor: { type: String, required: true },
    startsAt: { type: Date, required: true },
    status: { type: String, enum: ['booked', 'cancelled'], default: 'booked', required: true },
    clinicId: { type: String, required: true },
  },
  { timestamps: true }
);

// Only active bookings hold the slot. MongoDB enforces this across concurrent requests.
appointmentSchema.index(
  { clinicId: 1, doctor: 1, startsAt: 1 },
  {
    unique: true,
    collation: { locale: 'en', strength: 2 },
    partialFilterExpression: { status: 'booked' },
  }
);
appointmentSchema.index({ clinicId: 1, patientId: 1, startsAt: 1 });
appointmentSchema.index({ clinicId: 1, startsAt: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
