const { GoogleGenerativeAI } = require('@google/generative-ai');

// 🔑 הגדרת API Key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * יצירת שם ליצירת אמנות
 * @param {Object} artworkData - נתוני היצירה
 * @param {string} imageBase64 - תמונה בפורמט base64 (אופציונלי)
 * @returns {Promise<Array<string>>} - מערך של 5 הצעות לשם
 */
async function generateArtworkTitles(artworkData, imageBase64 = null) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    // 📝 הכנת ה-prompt
    let prompt = '';
    
    if (imageBase64) {
      prompt = `
אתה מומחה לאמנות ושמות יצירתיים. צפה בתמונה של יצירת האמנות וצור 5 שמות יפים ומקוריים המתאימים ליצירה זו.

התבסס על:
- מה שאתה רואה בתמונה (צבעים, נושא, רגש, סגנון)
- הפרטים הנוספים שניתנו (אם ישנם)

פרטי היצירה (אם צוינו):
- כותרת נוכחית: ${artworkData.title || 'לא צוין'}
- תיאור: ${artworkData.description || 'לא צוין'}
- סוג: ${artworkData.type || 'לא צוין'}
- טכניקה: ${artworkData.technique || 'לא צוין'}
- מחיר: ${artworkData.price || 'לא צוין'}

דרישות:
1. השמות צריכים להיות בעברית
2. יצירתיים ואמנותיים המשקפים את מה שרואים בתמונה
3. לא יותר מ-5 מילים כל שם
4. מתאימים לגלריה מקצועית
5. החזר רק רשימה של 5 שמות, כל שם בשורה נפרדת, ללא מספור ולא סימנים

פורמט: רשימה פשוטה ללא מספור ללא כוכביות
`;
    } else {
      prompt = `
אתה מומחה לאמנות ושמות יצירתיים. צור 5 שמות יפים ומקוריים ליצירת אמנות.

פרטי היצירה:
- כותרת נוכחית: ${artworkData.title || 'לא צוין'}
- תיאור: ${artworkData.description || 'לא צוין'}
- סוג: ${artworkData.type || 'לא צוין'}
- צבעים עיקריים: ${artworkData.colors || 'לא צוין'}
- טכניקה: ${artworkData.technique || 'לא צוין'}
- רגש/מצב רוח: ${artworkData.emotion || 'לא צוין'}
- מחיר: ${artworkData.price || 'לא צוין'}

דרישות:
1. השמות צריכים להיות בעברית
2. יצירתיים ואמנותיים
3. לא יותר מ-5 מילים כל שם
4. מתאימים לגלריה מקצועית
5. החזר רק רשימה של 5 שמות, כל שם בשורה נפרדת, ללא מספור ולא סימנים

פורמט: רשימה פשוטה ללא מספור ללא כוכביות
`;
    }

    console.log('🎨 שולח בקשה ל-Gemini API...');
    console.log('🖼️ כולל תמונה:', !!imageBase64);
    
    // אם יש תמונה, נשלח אותה יחד עם הטקסט
    let result;
    if (imageBase64) {
      // המרת base64 לפורמט שGemini מבין
      const imagePart = {
        inlineData: {
          data: imageBase64.split(',')[1] || imageBase64, // הסרת data:image/jpeg;base64,
          mimeType: 'image/jpeg'
        }
      };
      result = await model.generateContent([prompt, imagePart]);
    } else {
      result = await model.generateContent(prompt);
    }
    const response = result.response;
    const text = response.text();
    
    console.log('📥 תשובה מ-Gemini:', text);

    // 📋 פיצול התשובה למערך של שמות
    const titles = text
      .split('\n')
      .map(line => line.trim())
      .map(line => line.replace(/^[\d\.\-\*\•]\s*/, '')) // הסרת מספור וסימנים
      .filter(line => line.length > 0 && line.length < 100) // רק שורות תקינות
      .slice(0, 5); // לקחת רק 5 ראשונים

    console.log('✅ נוצרו שמות:', titles);
    return titles;

  } catch (error) {
    console.error('❌ שגיאה ביצירת שמות:', error);
    
    // טיפול בשגיאות ספציפיות
    if (error.message?.includes('API_KEY')) {
      throw new Error('API Key לא תקין. בדוק את GEMINI_API_KEY ב-.env');
    }
    if (error.message?.includes('quota')) {
      throw new Error('חרגת ממגבלת הבקשות החינמית. נסה שוב מאוחר יותר.');
    }
    
    throw new Error('לא הצלחנו ליצור שמות. נסה שוב מאוחר יותר.');
  }
}

/**
 * יצירת שם בודד מותאם אישית
 */
async function generateSingleTitle(artworkData, style = 'creative') {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const stylePrompts = {
      creative: 'יצירתי ומקורי',
      poetic: 'שירי ורומנטי',
      modern: 'מודרני ומינימליסטי',
      classic: 'קלאסי ומכובד',
      emotional: 'רגשי ומעורר השראה'
    };

    const prompt = `
צור שם ${stylePrompts[style] || 'יצירתי'} אחד ליצירת אמנות בעברית.

פרטי היצירה:
${JSON.stringify(artworkData, null, 2)}

דרישות:
- שם אחד בלבד
- בעברית
- לא יותר מ-5 מילים
- מתאים לגלריה מקצועית
- ללא מספור או סימנים

החזר רק את השם, ללא הסברים או סימני פיסוק נוספים.
`;

    const result = await model.generateContent(prompt);
    const title = result.response.text().trim().replace(/^[\d\.\-\*\•]\s*/, '');
    
    console.log('✅ נוצר שם:', title);
    return title;

  } catch (error) {
    console.error('❌ שגיאה ביצירת שם:', error);
    throw error;
  }
}

/**
 * בדיקת חיבור ל-API
 */
async function testConnection() {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY לא מוגדר ב-.env');
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent("שלום");
    
    console.log('✅ חיבור ל-Gemini API תקין');
    return { success: true, message: 'חיבור תקין' };
    
  } catch (error) {
    console.error('❌ שגיאה בחיבור ל-Gemini:', error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  generateArtworkTitles,
  generateSingleTitle,
  testConnection
};
