const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dob: { type: Date, required: true },
    phone: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, default: '' },
    clinicId: { type: String, required: true, trim: true },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

patientSchema.index({ clinicId: 1, createdAt: -1 });

module.exports = mongoose.model('Patient', patientSchema);
