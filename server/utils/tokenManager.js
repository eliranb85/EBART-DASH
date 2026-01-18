const axios = require('axios');
const getJWTToken = require('./getJWTToken');
// ודא שה-.env נטען (אם לא נטען ב-server.js)
// תמיד ננסה לטעון את ה-.env כדי לוודא שהמשתנים נטענו
const envPath = require('path').join(__dirname, '../.env');
const fs = require('fs');

function ensureEnvLoaded() {
  try {
    if (fs.existsSync(envPath)) {
      // תמיד נטען מחדש עם override כדי לוודא שהמשתנים מעודכנים
      // חשוב: override: true מבטיח שהמשתנים יתעדכנו גם אם הם כבר קיימים
      const result = require('dotenv').config({ path: envPath, override: true });
      if (result.error) {
        console.error('❌ Error loading .env:', result.error);
      } else {
        console.log('🔄 .env reloaded. WP_USERNAME:', process.env.WP_USERNAME ? `SET (${process.env.WP_USERNAME})` : 'NOT SET', 'WP_PASSWORD:', process.env.WP_PASSWORD ? `SET (length: ${process.env.WP_PASSWORD ? process.env.WP_PASSWORD.length : 0})` : 'NOT SET');
      }
    } else {
      console.warn('⚠️ .env file not found at:', envPath);
      console.warn('⚠️ Please create .env file with WP_USERNAME and WP_PASSWORD');
    }
  } catch (e) {
    console.error('❌ Error loading .env:', e.message);
    console.error('❌ Stack:', e.stack);
  }
}

// טעינה ראשונית
ensureEnvLoaded();

const WP_URL = 'https://ebartocp.com/wp-json/jwt-auth/v1/token';

// Cache לטוקן
let cachedToken = null;
let tokenExpiry = null;

/**
 * מקבל טוקן תקף - בודק אם הטוקן הקיים תקף, אם לא מחדש אותו
 * @returns {Promise<string>} JWT token
 */
async function getValidToken(forceRefresh = false) {
  // לוגים לדיבוג - תמיד נראה מה קורה
  console.log('🔍 getValidToken called - forceRefresh:', forceRefresh);
  
  try {
    // ודא שה-.env נטען לפני כל קריאה - תמיד עם override
    ensureEnvLoaded();
    
    // לוגים מפורטים על המשתנים
    console.log('🔍 After ensureEnvLoaded:');
    console.log('  WP_USERNAME:', process.env.WP_USERNAME ? `SET (${process.env.WP_USERNAME})` : 'NOT SET');
    console.log('  WP_PASSWORD:', process.env.WP_PASSWORD ? `SET (length: ${process.env.WP_PASSWORD.length})` : 'NOT SET');
    
    // אם לא נדרש רענון כפוי ויש טוקן ב-cache שעדיין תקף, נשתמש בו
    if (!forceRefresh && cachedToken && tokenExpiry && new Date() < tokenExpiry) {
      console.log('✅ Using cached token');
      return cachedToken;
    }
    
    // גישה פשוטה: תמיד ננסה להשתמש ב-credentials קודם
    // טעינה מחדש של המשתנים
    let username = process.env.WP_USERNAME ? process.env.WP_USERNAME.trim() : null;
    let password = process.env.WP_PASSWORD ? process.env.WP_PASSWORD.trim() : null;
    
    console.log('🔍 After trim:');
    console.log('  username:', username ? `"${username}" (length: ${username.length})` : 'null');
    console.log('  password:', password ? `SET (length: ${password.length})` : 'null');
    
    // הסרת quotes אם יש
    if (username && (username.startsWith('"') || username.startsWith("'"))) {
      username = username.slice(1, -1);
      console.log('🔍 Removed quotes from username:', username);
    }
    if (password && (password.startsWith('"') || password.startsWith("'"))) {
      password = password.slice(1, -1);
      console.log('🔍 Removed quotes from password, new length:', password.length);
    }
    
    console.log('🔍 Final values:');
    console.log('  username:', username ? `"${username}" (length: ${username.length})` : 'null');
    console.log('  password:', password ? `SET (length: ${password.length})` : 'null');
    console.log('  hasCredentials:', username && password && username.length > 0 && password.length > 0);
    
    // אם יש credentials, נשתמש בהם
    if (username && password && username.length > 0 && password.length > 0) {
      console.log('✅ Using credentials to get new token');
      try {
        const newToken = await getJWTToken(username, password);
        if (!newToken) {
          throw new Error('Token is empty');
        }
        cachedToken = newToken;
        tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
        console.log('✅ New token obtained and cached');
        return newToken;
      } catch (err) {
        console.error('❌ Failed to get token:', err.message);
        if (err.response) {
          console.error('📋 Error details:', err.response.status, err.response.data);
        }
        throw new Error(`Authentication failed: ${err.message}. Please check WP_USERNAME and WP_PASSWORD in .env file.`);
      }
    }
    
    // אם אין credentials, נזרוק שגיאה ברורה
    console.error('❌ WP_USERNAME and WP_PASSWORD are required!');
    console.error('❌ Current values:');
    console.error('   WP_USERNAME:', process.env.WP_USERNAME ? JSON.stringify(process.env.WP_USERNAME) : 'NOT SET');
    console.error('   WP_PASSWORD:', process.env.WP_PASSWORD ? 'SET (length: ' + process.env.WP_PASSWORD.length + ')' : 'NOT SET');
    console.error('❌ Please add to .env file:');
    console.error('   WP_USERNAME=eliranb');
    console.error('   WP_PASSWORD="Orti346519!@#"');
    console.error('❌ Make sure to restart the server after updating .env file!');
    throw new Error('WP_USERNAME and WP_PASSWORD are required in .env file. Please set them and restart the server.');
  } catch (error) {
    console.error('❌ Error in getValidToken:', error.message);
    throw error;
  }
}

/**
 * מנקה את ה-cache של הטוקן (לשימוש כשיש שגיאה)
 */
function clearTokenCache() {
  console.log('🗑️ Clearing token cache...');
  cachedToken = null;
  tokenExpiry = null;
}

/**
 * מקבל טוקן חדש (מאלץ רענון)
 */
async function refreshToken() {
  clearTokenCache();
  return await getValidToken(true);
}

module.exports = {
  getValidToken,
  refreshToken,
  clearTokenCache
};

