const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  clinicId: { type: String, required: true },
  action: {
    type: String, required: true,
    enum: ['read', 'create', 'update', 'archive', 'book', 'cancel', 'list'],
  },
  resourceType: { type: String, required: true, enum: ['patient', 'appointment'] },
  resourceId: { type: mongoose.Schema.Types.ObjectId, default: null },
  time: { type: Date, default: Date.now, required: true },
}, { versionKey: false });

module.exports = mongoose.model('Audit', schema);
