const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema({
  artworkId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', required: true },
  changes: [String], // example: ['price', 'location']
  updatedBy: { type: String, default: 'system' },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('AuditLog', AuditLogSchema);
