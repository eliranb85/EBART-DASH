# הוראות הגדרת API Keys

## 📋 רשימת API Keys נדרשים

### ✅ חובה (Required)

#### 1. Art Collection API Key
**למה:** לקבלת מחירי מכירות פומביות ורשומות מכירות

**איך להשיג:**
1. היכנס ל-https://partner.artcollection.io
2. הירשם/התחבר לחשבון שותף
3. עבור ל-Dashboard → API Keys
4. העתק את ה-API Key שלך

**הוסף ל-`.env`:**
```env
artCollectionApi=YOUR_ART_COLLECTION_API_KEY_HERE
```

---

### ⚙️ אופציונלי (Optional)

#### 2. OpenAI API Key
**למה:** להערכת מחיר חכמה של יצירות אמנות באמצעות AI (במיוחד לאמנים ללא Artist ID)

**איך להשיג:**
1. היכנס ל-https://platform.openai.com
2. הירשם/התחבר לחשבון
3. עבור ל-https://platform.openai.com/api-keys
4. לחץ "Create new secret key"
5. תן שם למפתח (למשל "EB Art Management")
6. העתק את המפתח (⚠️ לא תוכל לראות אותו שוב!)

**הוסף ל-`.env`:**
```env
OPENAI_API_KEY=sk-...YOUR_OPENAI_API_KEY_HERE
```

**הערות:**
- OpenAI API הוא בתשלום (צריך להוסיף כרטיס אשראי)
- המודל המשמש: `gpt-4o-mini` (זול מאוד: ~$0.15 לכל 1M tokens)
- אם לא תגדיר מפתח זה, המערכת תשתמש בהערכת מחיר בסיסית מבוססת כללים
- **חשוב לאמנים:** אם אין לך Artist ID, OpenAI יספק הערכת מחיר מבוססת על ניתוח ויזואלי!

---

#### 3. Google Cloud Vision API Key
**למה:** לניתוח ויזואלי של תמונות (צבעים דומיננטיים, תגיות, דמיון ויזואלי)

**איך להשיג:**
1. היכנס ל-https://console.cloud.google.com
2. צור פרויקט חדש או בחר פרויקט קיים
3. עבור ל-APIs & Services → Library
4. חפש "Cloud Vision API" והפעל אותו
5. עבור ל-APIs & Services → Credentials
6. לחץ "Create Credentials" → "API Key"
7. העתק את ה-API Key

**הוסף ל-`.env`:**
```env
GOOGLE_VISION_API_KEY=YOUR_GOOGLE_VISION_API_KEY_HERE
```

**הערות:**
- Google Vision API הוא בתשלום (יש free tier של 1,000 בקשות בחודש)
- אם לא תגדיר את זה, ניתוח ויזואלי לא יעבוד אבל שאר הפיצ'רים יעבדו

---

### 🆓 חינמי (לא דורש API Key)

#### 4. Metropolitan Museum of Art API
**למה:** חיפוש יצירות דומות ממוזיאון המטרופוליטן

**איך:** לא דורש API key - API פתוח וחינמי

#### 5. Art Institute of Chicago API
**למה:** חיפוש יצירות דומות ממוזיאון שיקגו

**איך:** לא דורש API key - API פתוח וחינמי

---

## 📝 איפה להוסיף את ה-Keys?

### בשרת (Server)
הוסף את ה-keys לקובץ `.env` בתיקיית `server/`:

```env
# Art Collection API (חובה)
artCollectionApi=your_art_collection_key_here

# OpenAI API (אופציונלי - להערכת מחיר חכמה)
OPENAI_API_KEY=sk-your_openai_key_here

# Google Vision API (אופציונלי - לניתוח ויזואלי)
GOOGLE_VISION_API_KEY=your_google_vision_key_here
```

### דוגמה לקובץ `.env` מלא:
```env
# WordPress
WP_USERNAME=your_username
WP_PASSWORD=your_password
WP_JWT_TOKEN=your_token
JWT_TOKEN=your_jwt_token

# MongoDB
MONGO_URI=mongodb://localhost:27017/ebart

# Art Collection API (חובה למחירי מכירות פומביות)
artCollectionApi=your_art_collection_api_key

# Google Vision API (אופציונלי לניתוח ויזואלי)
GOOGLE_VISION_API_KEY=your_google_vision_api_key
```

---

## ✅ בדיקה שהכל עובד

לאחר הוספת ה-keys:

1. **הפעל מחדש את השרת** (חשוב!)
2. בדוק את הקונסולה - אמור לראות:
   ```
   ✅ Art Collection route registered at /api/art-collection
   ✅ Analyze and Price route registered at /api/analyze-and-price
   ```

3. **בדוק Art Collection API:**
   - פתח את הטאב "מחירי יצירות"
   - הזן ID אמן
   - אם הכל תקין, תראה תוצאות

4. **בדוק ניתוח ויזואלי:**
   - פתח את הטאב "ניתוח והערכת מחיר"
   - העלה תמונה
   - אם Google Vision מוגדר, תראה צבעים ותגיות
   - אם לא, תראה אזהרה אבל שאר הפיצ'רים יעבדו

---

## 🔒 אבטחה

⚠️ **חשוב:**
- לעולם אל תעלה את קובץ `.env` ל-Git
- הקובץ `.env` כבר ב-`.gitignore` (אמור להיות)
- אל תשתף את ה-API keys שלך עם אחרים
- אם key נחשף, החלף אותו מיד

---

## 💰 עלויות

- **Art Collection API**: תלוי בתוכנית שלך (בדוק באתר שלהם)
- **Google Vision API**: 
  - Free tier: 1,000 בקשות בחודש
  - אחרי זה: ~$1.50 לכל 1,000 תמונות
- **Met Museum & Art Institute**: חינמי לחלוטין

---

## 🆘 בעיות נפוצות

### "Art Collection API key not configured"
- ודא שהוספת `artCollectionApi` ל-`.env`
- ודא שהשרת הופעל מחדש אחרי הוספת ה-key
- ודא שאין רווחים מיותרים בערך

### "Google Vision API not configured"
- זה בסדר אם לא הוספת את זה - זה אופציונלי
- אם רוצה ניתוח ויזואלי, הוסף את ה-key

### API מחזיר 503
- זה אומר שהשירות לא זמין כרגע
- המערכת תחזיר נתונים מהמטמון אם יש
- נסה שוב בעוד כמה דקות

---

## 📞 תמיכה

אם יש בעיות:
1. בדוק את הקונסולה של השרת - יש לוגים מפורטים
2. ודא שה-API keys תקינים (נסה אותם ישירות)
3. בדוק את ה-quotas של ה-APIs (אולי הגעת למגבלה)
