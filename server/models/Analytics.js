const mongoose = require('mongoose');

const AnalyticsSchema = new mongoose.Schema({
  // נתוני זמן צפייה
  viewTime: {
    artworkId: Number,
    viewTime: Number, // בשניות
    views: Number,
    date: Date
  },
  
  // נתוני יצירה ספציפית
  artworkStats: {
    artworkId: Number,
    totalViews: Number,
    totalViewTime: Number,
    averageViewTime: Number,
    lastViewed: Date
  },
  
  // סטטיסטיקות כלליות
  generalStats: {
    totalArtworks: Number,
    totalViews: Number,
    totalViewTime: Number,
    averageViewTime: Number,
    date: Date
  },
  
  // יצירות הכי נצפות
  topArtworks: [{
    artworkId: Number,
    artworkTitle: String,
    views: Number,
    viewTime: Number,
    rank: Number
  }],
  
  // שיתופים
  shares: {
    platform: String, // facebook, twitter, etc.
    count: Number,
    date: Date
  },
  
  // תאריכים
  dateFrom: Date,
  dateTo: Date,
  
  // סוג הנתונים
  dataType: {
    type: String,
    enum: ['view-time', 'artwork-stats', 'general-stats', 'top-artworks', 'shares', 'gallery-view', 'gallery-click'],
    required: true
  },
  
  // נתונים גולמיים
  rawData: mongoose.Schema.Types.Mixed
}, { timestamps: true });

// אינדקסים לחיפוש מהיר
AnalyticsSchema.index({ 'artworkStats.artworkId': 1 });
AnalyticsSchema.index({ 'viewTime.artworkId': 1, 'viewTime.date': 1 });
AnalyticsSchema.index({ dataType: 1, createdAt: -1 });

module.exports = mongoose.model('Analytics', AnalyticsSchema);






