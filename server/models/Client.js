const mongoose = require('mongoose');

const ClientSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['לקוח', 'אספן'], default: 'לקוח' }, // לקוח או אספן
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  notes: { type: String, default: '' }
}, { timestamps: true });

ClientSchema.index({ name: 1 });

module.exports = mongoose.model('Client', ClientSchema);
