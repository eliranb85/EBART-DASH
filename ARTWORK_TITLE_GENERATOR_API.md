# 🎨 APIs חינמיים ליצירת שמות ליצירות אמנות

## ✅ המלצה מס' 1: Google Gemini API (הכי טוב!)

### יתרונות:
- ✅ **לגמרי חינמי** - free tier נדיב מאוד
- ✅ **250,000 tokens לדקה**
- ✅ **15 בקשות לדקה** (Gemini Flash)
- ✅ **1,000 בקשות ליום**
- ✅ **איכות מעולה** - מודל חזק של Google
- ✅ **תמיכה בעברית**

### מודלים זמינים בחינם (2026):
1. **Gemini 2.5 Flash-Lite** - הכי זול וזריז
2. **Gemini 2.0 Flash** - מאוזן
3. **Gemini 2.5 Pro** - האיכותי ביותר (free tier מוגבל)

### קבלת API Key:
1. לך ל: https://aistudio.google.com/apikey
2. לחץ על "Get API key"
3. בחר פרויקט או צור חדש
4. העתק את ה-API key

---

## 📝 דוגמת קוד - שילוב במערכת

### 1. התקנה
```bash
npm install @google/generative-ai
```

### 2. יצירת Service (Backend)

צור קובץ: `server/services/artworkTitleGenerator.js`

```javascript
const { GoogleGenerativeAI } = require('@google/generative-ai');

// 🔑 הגדרת API Key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * יצירת שם ליצירת אמנות
 * @param {Object} artworkData - נתוני היצירה
 * @returns {Promise<Array<string>>} - מערך של 5 הצעות לשם
 */
async function generateArtworkTitles(artworkData) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    // 📝 הכנת ה-prompt
    const prompt = `
אתה מומחה לאמנות ושמות יצירתיים. צור 5 שמות יפים ומקוריים ליצירת אמנות.

פרטי היצירה:
- סוג: ${artworkData.type || 'לא צוין'}
- תיאור: ${artworkData.description || 'לא צוין'}
- צבעים עיקריים: ${artworkData.colors || 'לא צוין'}
- טכניקה: ${artworkData.technique || 'לא צוין'}
- רגש: ${artworkData.emotion || 'לא צוין'}

דרישות:
1. השמות צריכים להיות בעברית
2. יצירתיים ואמנותיים
3. לא יותר מ-5 מילים כל שם
4. מתאימים לגלריה מקצועית
5. החזר רק רשימה של 5 שמות, כל שם בשורה נפרדת

פורמט: רשימה פשוטה ללא מספור
`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // 📋 פיצול התשובה למערך של שמות
    const titles = text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && !line.match(/^\d+\./)) // הסרת מספור
      .slice(0, 5); // לקחת רק 5 ראשונים

    return titles;

  } catch (error) {
    console.error('❌ שגיאה ביצירת שמות:', error);
    throw new Error('לא הצלחנו ליצור שמות. נסה שוב מאוחר יותר.');
  }
}

/**
 * יצירת שם בודד מותאם אישית
 */
async function generateSingleTitle(artworkData, style = 'creative') {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const stylePrompts = {
      creative: 'יצירתי ומקורי',
      poetic: 'שירי ורומנטי',
      modern: 'מודרני ומינימליסטי',
      classic: 'קלאסי ומכובד',
      emotional: 'רגשי ומעורר השראה'
    };

    const prompt = `
צור שם ${stylePrompts[style]} אחד ליצירת אמנות.

פרטי היצירה:
${JSON.stringify(artworkData, null, 2)}

החזר רק את השם, ללא הסברים.
`;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();

  } catch (error) {
    console.error('❌ שגיאה ביצירת שם:', error);
    throw error;
  }
}

module.exports = {
  generateArtworkTitles,
  generateSingleTitle
};
```

### 3. יצירת Route (Backend)

צור קובץ: `server/routes/artwork-title-generator.js`

```javascript
const express = require('express');
const router = express.Router();
const { generateArtworkTitles, generateSingleTitle } = require('../services/artworkTitleGenerator');

// 🎨 יצירת 5 הצעות לשם
router.post('/generate', async (req, res) => {
  try {
    const artworkData = req.body;
    
    console.log('📝 מייצר שמות ליצירה:', artworkData);
    
    const titles = await generateArtworkTitles(artworkData);
    
    res.json({
      success: true,
      titles: titles,
      count: titles.length
    });

  } catch (error) {
    console.error('❌ שגיאה בהפקת שמות:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 🎯 יצירת שם בודד לפי סטייל
router.post('/generate-single', async (req, res) => {
  try {
    const { artworkData, style } = req.body;
    
    const title = await generateSingleTitle(artworkData, style);
    
    res.json({
      success: true,
      title: title
    });

  } catch (error) {
    console.error('❌ שגיאה בהפקת שם:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ✅ בדיקת חיבור
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'Artwork Title Generator API is working! ✅'
  });
});

module.exports = router;
```

### 4. רישום ב-server.js

הוסף ל-`server/server.js`:

```javascript
const artworkTitleGeneratorRoute = require('./routes/artwork-title-generator');

// רישום ה-route
app.use('/api/artwork-titles', artworkTitleGeneratorRoute);
console.log('✅ Artwork Title Generator route registered at /api/artwork-titles');
```

### 5. הגדרת API Key ב-.env

הוסף ל-`server/.env`:

```env
GEMINI_API_KEY=your_api_key_here
```

---

## 🎨 Frontend Service

צור קובץ: `ebart-dashboard/ebart-dashboard/src/services/artworkTitleService.js`

```javascript
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api/artwork-titles';

/**
 * יצירת 5 הצעות לשם יצירה
 */
export const generateTitles = async (artworkData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/generate`, artworkData);
    return response.data;
  } catch (error) {
    console.error('❌ שגיאה ביצירת שמות:', error);
    throw error;
  }
};

/**
 * יצירת שם בודד לפי סטייל
 */
export const generateSingleTitle = async (artworkData, style = 'creative') => {
  try {
    const response = await axios.post(`${API_BASE_URL}/generate-single`, {
      artworkData,
      style
    });
    return response.data;
  } catch (error) {
    console.error('❌ שגיאה ביצירת שם:', error);
    throw error;
  }
};

/**
 * בדיקת חיבור
 */
export const testConnection = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/test`);
    return response.data;
  } catch (error) {
    console.error('❌ שגיאה בבדיקת חיבור:', error);
    throw error;
  }
};
```

---

## 📋 דוגמת שימוש ב-React Component

```javascript
import React, { useState } from 'react';
import { generateTitles } from '../services/artworkTitleService';

function NewArtworkForm() {
  const [artworkData, setArtworkData] = useState({
    type: '',
    description: '',
    colors: '',
    technique: '',
    emotion: ''
  });
  
  const [suggestedTitles, setSuggestedTitles] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleGenerateTitles = async () => {
    setLoading(true);
    try {
      const result = await generateTitles(artworkData);
      setSuggestedTitles(result.titles);
    } catch (error) {
      alert('שגיאה ביצירת שמות: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>יצירת יצירה חדשה</h2>
      
      <input
        placeholder="סוג היצירה (ציור, פיסול, וכו')"
        value={artworkData.type}
        onChange={(e) => setArtworkData({...artworkData, type: e.target.value})}
      />
      
      <textarea
        placeholder="תיאור היצירה"
        value={artworkData.description}
        onChange={(e) => setArtworkData({...artworkData, description: e.target.value})}
      />
      
      <button onClick={handleGenerateTitles} disabled={loading}>
        {loading ? '🔄 מייצר שמות...' : '🎨 הצע שמות'}
      </button>
      
      {suggestedTitles.length > 0 && (
        <div>
          <h3>הצעות לשם:</h3>
          <ul>
            {suggestedTitles.map((title, index) => (
              <li key={index}>
                <button onClick={() => setArtworkData({...artworkData, title})}>
                  {title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
```

---

## 🚀 אפשרויות נוספות (פחות מומלצות)

### 2. Hugging Face Inference API
- ✅ **$0.10 חינם לחודש**
- ❌ **מוגבל מאוד** (מספיק רק ל-~10-20 בקשות)
- 🔗 https://huggingface.co/inference-api

### 3. OpenAI GPT-3.5-Turbo
- ✅ **איכות מצוינת**
- ❌ **לא חינמי** - $0.50 ל-1M tokens input
- 💰 זול יחסית אבל לא free tier

### 4. Cohere API
- ✅ **Free tier זמין**
- ✅ **100 בקשות לדקה**
- ⚠️ **מוגבל לחודש** הראשון
- 🔗 https://cohere.com/pricing

---

## 💡 טיפים לשימוש

1. **שמור על ה-prompt ממוקד** - תן פרטים ספציפיים על היצירה
2. **השתמש ב-caching** - שמור תוצאות כדי לחסוך בקשות
3. **טיפול בשגיאות** - הוסף fallback למקרה שה-API לא זמין
4. **Rate limiting** - שים לב למגבלות (15 RPM בחינם)
5. **בדוק באופן רגיל** - Google עשויים לשנות את המגבלות

---

## 🎯 סיכום

**המלצה:** **Google Gemini 2.0 Flash** - הכי טוב בחינם!
- 250,000 tokens/דקה
- 15 בקשות/דקה
- איכות מעולה
- תמיכה בעברית

**עלות:** **$0** 🎉
