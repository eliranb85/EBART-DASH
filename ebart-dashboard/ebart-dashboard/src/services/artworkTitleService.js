import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api/artwork-titles';

/**
 * יצירת 5 הצעות לשם יצירה
 * @param {Object} artworkData - נתוני היצירה (title, description, type, etc.)
 * @param {string} imageBase64 - תמונה בפורמט base64 (אופציונלי)
 * @returns {Promise<Object>} - { success, titles, count }
 */
export const generateTitles = async (artworkData, imageBase64 = null) => {
  try {
    console.log('🎨 שולח בקשה ליצירת שמות:', artworkData);
    console.log('🖼️ כולל תמונה:', !!imageBase64);
    
    const response = await axios.post(`${API_BASE_URL}/generate`, {
      artworkData,
      imageBase64
    }, {
      timeout: 60000, // 60 שניות - ניתוח תמונה יכול לקחת זמן
      maxContentLength: 100000000, // 100MB
      maxBodyLength: 100000000
    });
    
    console.log('✅ התקבלו שמות:', response.data);
    return response.data;
    
  } catch (error) {
    console.error('❌ שגיאה ביצירת שמות:', error);
    
    if (error.response) {
      // השרת החזיר שגיאה
      throw new Error(error.response.data.error || 'שגיאה בשרת');
    } else if (error.request) {
      // הבקשה נשלחה אך לא התקבלה תשובה
      throw new Error('אין תקשורת עם השרת. בדוק שהשרת פועל.');
    } else {
      // משהו אחר קרה
      throw new Error(error.message || 'שגיאה לא ידועה');
    }
  }
};

/**
 * יצירת שם בודד לפי סטייל
 * @param {Object} artworkData - נתוני היצירה
 * @param {string} style - סוג הסטייל: creative, poetic, modern, classic, emotional
 * @returns {Promise<Object>} - { success, title }
 */
export const generateSingleTitle = async (artworkData, style = 'creative') => {
  try {
    console.log('🎯 שולח בקשה לשם בודד, סטייל:', style);
    
    const response = await axios.post(`${API_BASE_URL}/generate-single`, {
      artworkData,
      style
    });
    
    console.log('✅ התקבל שם:', response.data);
    return response.data;
    
  } catch (error) {
    console.error('❌ שגיאה ביצירת שם:', error);
    
    if (error.response) {
      throw new Error(error.response.data.error || 'שגיאה בשרת');
    } else if (error.request) {
      throw new Error('אין תקשורת עם השרת. בדוק שהשרת פועל.');
    } else {
      throw new Error(error.message || 'שגיאה לא ידועה');
    }
  }
};

/**
 * בדיקת חיבור ל-API
 * @returns {Promise<Object>} - { success, message, geminiConnected }
 */
export const testConnection = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/test`);
    return response.data;
  } catch (error) {
    console.error('❌ שגיאה בבדיקת חיבור:', error);
    
    if (error.response) {
      return {
        success: false,
        error: error.response.data.error || 'שגיאה בשרת'
      };
    } else {
      return {
        success: false,
        error: 'אין תקשורת עם השרת'
      };
    }
  }
};

/**
 * העתקת טקסט ללוח (Clipboard)
 */
export const copyToClipboard = (text) => {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  } else {
    // fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      return Promise.resolve();
    } catch (err) {
      return Promise.reject(err);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};
