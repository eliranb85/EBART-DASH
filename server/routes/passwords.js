const express = require('express');
const router = express.Router();

// טעינת המודל עם טיפול בשגיאות
let Password;
try {
  console.log('🔄 Loading Password model in routes...');
  Password = require('../models/Password');
  console.log('✅ Password model loaded in routes:', typeof Password);
} catch (err) {
  console.error('❌ Error loading Password model in routes:', err.message);
  console.error('❌ Error stack:', err.stack);
  throw err; // זורק שגיאה כדי שה-route לא ייטען
}

const crypto = require('crypto');

// Middleware לבדיקת אימות (ניתן להוסיף JWT authentication)
// כרגע מאפשר גישה עם כל Authorization header לצורך פיתוח
const authenticate = (req, res, next) => {
  // כאן ניתן להוסיף בדיקת JWT token
  // כרגע נעשה בלי אימות חזק - מומלץ להוסיף
  // לצורך פיתוח, מאפשרים גישה גם בלי Authorization header
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    // לצורך פיתוח - מאפשרים גישה בלי אימות
    // בסביבת production, יש להחזיר 401
    console.warn('⚠️ Password access without Authorization header (development mode)');
  }
  next();
};

// Route לבדיקה שהשרת עובד
router.get('/test', (req, res) => {
  console.log('✅ Password route test endpoint called');
  res.json({ message: 'Password route is working!', status: 'ok' });
});

// GET all passwords (ללא הססמאות המוצפנות)
router.get('/', authenticate, async (req, res) => {
  try {
    const { category, search, favorite } = req.query;
    let query = {};
    
    if (category && category !== 'all') {
      query.category = category;
    }
    
    if (favorite === 'true') {
      query.isFavorite = true;
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { url: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    const passwords = await Password.find(query)
      .sort({ isFavorite: -1, createdAt: -1 })
      .select('-encryptedPassword -iv -authTag -history');
    
    res.json(passwords);
  } catch (err) {
    console.error('❌ Error fetching passwords:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET categories - MUST be before /:id route
router.get('/categories/list', authenticate, async (req, res) => {
  try {
    const categories = await Password.distinct('category');
    res.json(categories.sort());
  } catch (err) {
    console.error('❌ Error fetching categories:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST password strength check - MUST be before /:id route
router.post('/check-strength', authenticate, (req, res) => {
  try {
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }
    
    let strength = 0;
    let feedback = [];
    
    // בדיקת אורך
    if (password.length >= 8) strength += 1;
    else feedback.push('הססמה קצרה מדי (מינימום 8 תווים)');
    
    if (password.length >= 12) strength += 1;
    
    // בדיקת מספרים
    if (/\d/.test(password)) strength += 1;
    else feedback.push('מומלץ להוסיף מספרים');
    
    // בדיקת אותיות גדולות
    if (/[A-Z]/.test(password)) strength += 1;
    else feedback.push('מומלץ להוסיף אותיות גדולות');
    
    // בדיקת אותיות קטנות
    if (/[a-z]/.test(password)) strength += 1;
    else feedback.push('מומלץ להוסיף אותיות קטנות');
    
    // בדיקת תווים מיוחדים
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength += 1;
    else feedback.push('מומלץ להוסיף תווים מיוחדים');
    
    // חוזק סופי
    let strengthLevel = 'חלש';
    if (strength >= 5) strengthLevel = 'חזק';
    else if (strength >= 3) strengthLevel = 'בינוני';
    
    res.json({
      strength: strength,
      strengthLevel: strengthLevel,
      feedback: feedback.length > 0 ? feedback : ['הססמה חזקה!'],
      maxStrength: 6
    });
  } catch (err) {
    console.error('❌ Error checking password strength:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET password by ID (עם ססמה מפוענחת - רק אם מבקשים)
// This MUST be after specific routes like /categories/list and /check-strength
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { decrypt: shouldDecrypt } = req.query;
    const password = await Password.findById(req.params.id);
    
    if (!password) {
      return res.status(404).json({ error: 'Password not found' });
    }
    
    if (shouldDecrypt === 'true') {
      // פענוח הססמה
      try {
        const decryptedPassword = password.getPassword();
        const passwordObj = password.toObject();
        passwordObj.password = decryptedPassword; // הוספת הססמה המפוענחת
        return res.json(passwordObj);
      } catch (decryptError) {
        return res.status(500).json({ error: 'Failed to decrypt password' });
      }
    } else {
      // החזרה ללא ססמה
      return res.json(password);
    }
  } catch (err) {
    console.error('❌ Error fetching password:', err);
    res.status(500).json({ error: err.message });
  }
});

// CREATE new password
router.post('/', authenticate, async (req, res) => {
  try {
    console.log('📥 Received POST request to /api/passwords');
    console.log('📦 Request body:', { ...req.body, password: req.body.password ? '***' : undefined });
    
    const { title, username, password, url, notes, category, tags, expiresAt, isFavorite } = req.body;
    
    if (!title || !password) {
      console.error('❌ Missing required fields:', { title: !!title, password: !!password });
      return res.status(400).json({ error: 'Title and password are required' });
    }
    
    console.log('✅ Creating new password:', { title, username, category });
    
    const newPassword = new Password({
      title,
      username: username || '',
      url: url || '',
      notes: notes || '',
      category: category || 'General',
      tags: tags || [],
      expiresAt: expiresAt || null,
      isFavorite: isFavorite || false
    });
    
    // הצפנת הססמה
    console.log('🔐 Encrypting password...');
    newPassword.setPassword(password);
    console.log('✅ Password encrypted successfully');
    
    console.log('💾 Saving password to database...');
    await newPassword.save();
    console.log('✅ Password saved successfully:', newPassword._id);
    
    // החזרה ללא נתונים רגישים
    const response = newPassword.toJSON();
    console.log('📤 Sending response:', { ...response, _id: response._id });
    res.status(201).json(response);
  } catch (err) {
    console.error('❌ Error creating password:', err);
    console.error('❌ Error stack:', err.stack);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// UPDATE password
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { title, username, password, url, notes, category, tags, expiresAt, isFavorite } = req.body;
    const passwordDoc = await Password.findById(req.params.id);
    
    if (!passwordDoc) {
      return res.status(404).json({ error: 'Password not found' });
    }
    
    // עדכון שדות רגילים
    if (title) passwordDoc.title = title;
    if (username !== undefined) passwordDoc.username = username;
    if (url !== undefined) passwordDoc.url = url;
    if (notes !== undefined) passwordDoc.notes = notes;
    if (category) passwordDoc.category = category;
    if (tags) passwordDoc.tags = tags;
    if (expiresAt !== undefined) passwordDoc.expiresAt = expiresAt;
    if (isFavorite !== undefined) passwordDoc.isFavorite = isFavorite;
    
    // עדכון ססמה (אם סופקה)
    if (password) {
      passwordDoc.setPassword(password);
    }
    
    await passwordDoc.save();
    
    // החזרה ללא נתונים רגישים
    res.json(passwordDoc.toJSON());
  } catch (err) {
    console.error('❌ Error updating password:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE password
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const password = await Password.findByIdAndDelete(req.params.id);
    
    if (!password) {
      return res.status(404).json({ error: 'Password not found' });
    }
    
    res.json({ message: 'Password deleted successfully' });
  } catch (err) {
    console.error('❌ Error deleting password:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

