const mongoose = require('mongoose');
const crypto = require('crypto');

// מפתח הצפנה - צריך להיות מאוחסן בסביבה מאובטחת
// אם לא מוגדר ב-.env, נוצר מפתח אוטומטית (פחות מאובטח - רק לפיתוח)
let ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
if (!ENCRYPTION_KEY) {
  console.warn('⚠️ ENCRYPTION_KEY not found in .env - using generated key (NOT SECURE for production!)');
  ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');
  console.warn('⚠️ Generated encryption key. Please add ENCRYPTION_KEY to .env file');
} else {
  // אם המפתח הוא hex string באורך 64 תווים - משתמש בו ישירות
  // אחרת - הופך אותו ל-hex hash (32 bytes)
  if (ENCRYPTION_KEY.length === 64 && /^[0-9a-fA-F]+$/.test(ENCRYPTION_KEY)) {
    // המפתח הוא hex תקין
    console.log('✅ Using provided hex encryption key');
  } else {
    // המפתח הוא טקסט - הופך אותו ל-hex hash של 32 bytes
    console.warn('⚠️ ENCRYPTION_KEY is not hex - converting to hash');
    const hash = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest('hex');
    ENCRYPTION_KEY = hash; // sha256 מחזיר בדיוק 64 תווים hex (32 bytes)
    console.log('✅ Converted ENCRYPTION_KEY to hex hash');
  }
}
const ALGORITHM = 'aes-256-gcm';

// פונקציה להצפנת ססמה
function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex')
  };
}

// פונקציה לפענוח ססמה
function decrypt(encryptedData, iv, authTag) {
  try {
    const decipher = crypto.createDecipheriv(
      ALGORITHM,
      Buffer.from(ENCRYPTION_KEY, 'hex'),
      Buffer.from(iv, 'hex')
    );
    
    decipher.setAuthTag(Buffer.from(authTag, 'hex'));
    
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    throw new Error('Failed to decrypt password');
  }
}

const PasswordSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true,
    trim: true
  },
  username: { 
    type: String, 
    default: '',
    trim: true
  },
  // שדות מוצפנים
  encryptedPassword: { type: String, required: true },
  iv: { type: String, required: true },
  authTag: { type: String, required: true },
  
  url: { 
    type: String, 
    default: '',
    trim: true
  },
  notes: { 
    type: String, 
    default: '',
    trim: true
  },
  category: { 
    type: String, 
    default: 'General',
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  // תאריכים
  lastChanged: { 
    type: Date, 
    default: Date.now 
  },
  expiresAt: { 
    type: Date, 
    default: null
  },
  // הגדרות אבטחה
  requiresMasterPassword: {
    type: Boolean,
    default: false
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  // היסטוריית שינויים
  history: [{
    password: {
      encryptedPassword: String,
      iv: String,
      authTag: String
    },
    changedAt: { type: Date, default: Date.now },
    changedBy: String
  }]
}, { 
  timestamps: true
});

// אינדקסים לחיפוש מהיר
PasswordSchema.index({ title: 1 });
PasswordSchema.index({ category: 1 });
PasswordSchema.index({ tags: 1 });
PasswordSchema.index({ isFavorite: 1 });

// Virtual field לפענוח ססמה
PasswordSchema.virtual('decryptedPassword').get(function() {
  try {
    return decrypt(this.encryptedPassword, this.iv, this.authTag);
  } catch (error) {
    return null;
  }
});

// Method לשמירת ססמה מוצפנת
PasswordSchema.methods.setPassword = function(password) {
  const encrypted = encrypt(password);
  this.encryptedPassword = encrypted.encryptedData;
  this.iv = encrypted.iv;
  this.authTag = encrypted.authTag;
  this.lastChanged = new Date();
  
  // שמירה בהיסטוריה
  this.history.push({
    password: {
      encryptedPassword: this.encryptedPassword,
      iv: this.iv,
      authTag: this.authTag
    },
    changedAt: new Date(),
    changedBy: 'system'
  });
  
  // שמירת רק 10 שינויים אחרונים
  if (this.history.length > 10) {
    this.history.shift();
  }
};

// Method לקבלת ססמה מפוענחת
PasswordSchema.methods.getPassword = function() {
  try {
    return decrypt(this.encryptedPassword, this.iv, this.authTag);
  } catch (error) {
    throw new Error('Failed to decrypt password');
  }
};

// Method לביטול חשיפת נתונים רגישים ב-JSON
PasswordSchema.methods.toJSON = function() {
  const obj = this.toObject();
  // הסרת הנתונים המוצפנים מה-JSON response
  delete obj.encryptedPassword;
  delete obj.iv;
  delete obj.authTag;
  delete obj.history;
  return obj;
};

// Pre-save hook לוידוא הצפנה
PasswordSchema.pre('save', function(next) {
  // אם הססמה לא מוצפנת, לא לשמור
  if (!this.encryptedPassword || !this.iv || !this.authTag) {
    if (!this.isNew) {
      return next(); // אם זה עדכון ולא יצירה חדשה, אפשר להמשיך
    }
    return next(new Error('Password must be encrypted before saving'));
  }
  next();
});

module.exports = mongoose.model('Password', PasswordSchema);

