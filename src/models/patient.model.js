const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dob: { type: Date, required: true },
    phone: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, default: '' },
    // Step 4 will assign clinic ownership from the API key.
    clinicId: { type: String, trim: true },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Patient', patientSchema);
