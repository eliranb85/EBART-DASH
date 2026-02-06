const mongoose = require('mongoose');

const ArtworkSchema = new mongoose.Schema({
  wpId: { 
    type: Number, 
    required: false, // לא חובה - נטפל בזה ב-route
    unique: true,
    sparse: true, // מאפשר null/undefined להיות ייחודיים
    default: function() {
      // default value - אבל נטפל בזה ב-route לפני שמירה
      return Math.floor(Date.now() / 1000);
    }
  },
  
  // שדות בסיסיים WordPress
  title: String,
  content: String, // Content/Editor
  excerpt: String,
  slug: String,
  date: Date,
  modified: Date,
  status: String, // publish / draft
  imageUrl: String, // Featured Image
  featuredMedia: Number,
  author: Number,
  link: String,
  format: String,
  
  // Taxonomies
  categories: [mongoose.Schema.Types.Mixed], // artwork_category
  mediums: [String], // artwork_medium (taxonomy - לא בשימוש)
  
  // ACF fields
  acf: Object,
  
  // שמירת כל ה-meta fields מהאובייקט המקורי
  allMetaFields: { type: mongoose.Schema.Types.Mixed, default: {} },

  // Meta Fields - שדות בסיסיים
  artistName: String, // _artwork_artist_name
  year: String, // _artwork_year
  inventory: String, // _artwork_inventory_number
  width: String, // _artwork_width (מספר)
  height: String, // _artwork_height (מספר)
  unit: String, // _artwork_dimensions_unit (cm/in/mm, ברירת מחדל: cm)
  price: Number, // _artwork_price (מספר)
  currency: String, // _artwork_currency (USD/EUR/GBP/JPY, ברירת מחדל: USD)
  saleStatus: String, // _artwork_is_sold (0/1 -> נמכר/זמין למכירה)
  soldToClientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null }, // נמכר ללקוח
  location: String, // _artwork_location
  medium: String, // _artwork_medium (חומר/טכניקה)
  description: String, // _artwork_description (Rich Text Editor)
  quote: String, // _artwork_quote (Rich Text Editor)
  cta: String, // _artwork_cta (CTA BUTTON)
  cta2: String, // _artwork_cta_2 (CTA TEXT)
  order: Number, // _artwork_order (סדר מיון)
  
  // שדות עברית
  artistNameHe: String, // _artwork_artist_name_he
  yearHe: String, // _artwork_year_he
  priceIls: Number, // _artwork_price_ils (מחיר בשקלים)
  locationHe: String, // _artwork_location_he
  descriptionHe: String, // _artwork_description_he (Rich Text Editor)
  inventoryHe: String, // _artwork_inventory_number_he
  
  // Rank Math SEO fields
  rankMathTitle: String, // rank_math_title
  rankMathDescription: String, // rank_math_description
  rankMathFocusKeyword: String, // rank_math_focus_keyword
  
  // ALT Text של התמונה
  altText: String, // _wp_attachment_image_alt (של התמונה)
  
  // שדות ישנים (לשמירת תאימות)
  notes: String,

  // שדות מעקב פנימי בלבד - לא מסנכרנים לוורדפרס
  internalLoanToGallery: String,   // השאלה לגלריה
  internalLoanToExhibition: String, // השאלה לתערוכה
  internalTrackingDate: Date,      // מעקב: תאריך
  internalTrackingLocation: String, // מעקב: מיקום
  internalPhysicalCondition: String // מעקב: מצב פיזי

}, { timestamps: true });

module.exports = mongoose.model('Artwork', ArtworkSchema);
