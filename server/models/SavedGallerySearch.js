const mongoose = require('mongoose');

const SavedGallerySearchSchema = new mongoose.Schema({
  address: { type: String, default: '' },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  radius: { type: Number, default: 10000 },
  keyword: { type: String, default: 'contemporary art gallery' },
  minRating: { type: Number, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.models.SavedGallerySearch || mongoose.model('SavedGallerySearch', SavedGallerySearchSchema);
