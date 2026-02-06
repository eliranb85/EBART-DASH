const mongoose = require('mongoose');

/**
 * שמירת Snapshot אוטומטי לפני כל שינוי ביצירה
 * מאפשר השוואת גרסאות ושחזור לגרסה קודמת
 */
const ArtworkVersionSchema = new mongoose.Schema({
  artworkId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', required: true },
  // Snapshot של היצירה לפני השינוי
  snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  // מספר גרסה (לנוחות)
  versionNumber: { type: Number, default: 1 },
  // מי ביצע את השינוי (משתמש/מערכת)
  updatedBy: { type: String, default: 'system' },
  // תאריך שמירת הגרסה
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// אינדקס לחיפוש מהיר לפי יצירה
ArtworkVersionSchema.index({ artworkId: 1, createdAt: -1 });

module.exports = mongoose.model('ArtworkVersion', ArtworkVersionSchema);
