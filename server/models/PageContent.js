const mongoose = require('mongoose');

/**
 * תוכן דף באתר – כותרת, טקסט, תמונה וכפתור.
 * נשמר באפליקציה ומוצג בדף באתר (למשל וורדפרס) דרך GET /api/page-content/:pageId
 */
const PageContentSchema = new mongoose.Schema({
  pageId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  title: { type: String, default: '' },
  text: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  buttonLabel: { type: String, default: '' },
  buttonLink: { type: String, default: '' }
}, { timestamps: true });

PageContentSchema.index({ pageId: 1 });

module.exports = mongoose.model('PageContent', PageContentSchema);
