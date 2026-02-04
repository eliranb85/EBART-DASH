# 📊 מערכת Analytics לניהול יצירות אמנות

## 🎯 סקירה כללית

מערכת Analytics מלאה למעקב אחרי צפיות ושיתופים של יצירות אמנות, עם אפשרות לאסוף נתונים אמיתיים מאתר WordPress או להשתמש בנתוני דמה לבדיקה.

---

## ✨ תכונות

### 📈 דשבורד Analytics מתקדם
- **סטטיסטיקות כלליות** - סה"כ צפיות, זמן צפייה ממוצע, מספר יצירות נצפות
- **יצירות פופולריות** - טבלה של היצירות הכי נצפות
- **ניתוח זמן צפייה** - נתונים לפי תאריכים עם סינון
- **מעקב שיתופים** - Facebook, Twitter, LinkedIn, WhatsApp
- **חיפוש יצירה ספציפית** - נתונים מפורטים לכל יצירה

### 🔌 API מקומי מלא
- `POST /api/local-analytics/track/view` - רישום צפייה
- `POST /api/local-analytics/track/share` - רישום שיתוף
- `GET /api/local-analytics/stats` - סטטיסטיקות כלליות
- `GET /api/local-analytics/top/view-time` - יצירות הכי נצפות
- `GET /api/local-analytics/artwork/:id` - נתוני יצירה ספציפית
- `GET /api/local-analytics/view-time` - זמן צפייה לפי תאריכים
- `GET /api/local-analytics/shares` - שיתופים לפי פלטפורמה

### 🔧 פלאגין WordPress
- מעקב אוטומטי אחרי צפיות
- מדידת זמן צפייה מדויק
- כפתורי שיתוף מעוצבים
- שליחת נתונים בזמן אמת

---

## 📂 מבנה הפרויקט

```
D:\web dev\eb art managment\
│
├── 📁 server/
│   ├── 📁 routes/
│   │   ├── local-analytics.js        ← API מקומי לניהול נתונים
│   │   └── analytics.js              ← API ישן (WordPress)
│   ├── 📁 models/
│   │   └── Analytics.js              ← מודל MongoDB
│   ├── seed-analytics.js             ← הזרעת נתוני דמה
│   ├── test-analytics-endpoint.js    ← בדיקת API
│   └── server.js                     ← שרת ראשי
│
├── 📁 ebart-dashboard/ebart-dashboard/src/
│   └── 📁 components/
│       └── AnalyticsDashboard.js     ← קומפוננט דשבורד
│
├── 📁 wordpress-plugin/
│   ├── ebart-analytics-tracker.php   ← פלאגין WordPress
│   └── README.md
│
├── 📁 מדריכים/
│   ├── START_HERE.md                 ← נקודת התחלה ⭐
│   ├── QUICK_START_REAL_ANALYTICS.md
│   ├── INSTALL_REAL_TRACKING.md
│   ├── ANALYTICS_SETUP_INSTRUCTIONS.md
│   └── ANALYTICS_SOLUTION.md
│
└── 📁 סקריפטים/
    ├── start-analytics-system.bat    ← הפעלה אוטומטית (Windows)
    └── start-analytics-system.ps1    ← הפעלה אוטומטית (PowerShell)
```

---

## 🚀 התחלה מהירה

### אופציה 1: הפעלה אוטומטית (מומלץ!)

**Windows (CMD):**
```cmd
start-analytics-system.bat
```

**PowerShell:**
```powershell
.\start-analytics-system.ps1
```

בחר אופציה מהתפריט:
- [1] הפעלה מלאה עם נתוני דמה
- [2] רק שרת
- [3] הוסף נתוני דמה
- [4] בדוק API
- [5] פתח מדריכים

### אופציה 2: הפעלה ידנית

**1. הפעל את השרת:**
```powershell
cd "D:\web dev\eb art managment\server"
node server.js
```

**2. הוסף נתוני דמה (אופציונלי):**
```powershell
cd "D:\web dev\eb art managment\server"
node seed-analytics.js
```

**3. הפעל את הדשבורד:**
```powershell
cd "D:\web dev\eb art managment\ebart-dashboard\ebart-dashboard"
npm start
```

**4. פתח בדפדפן:**
```
http://localhost:3000
```
לחץ על טאב **"ניתוח"** 📊

---

## 🌐 נתונים אמיתיים מהאתר

### התקנה מהירה:

1. **העתק את הפלאגין ל-WordPress:**
   ```
   העתק: wordpress-plugin/ebart-analytics-tracker.php
   אל: /wp-content/plugins/ebart-analytics-tracker/
   ```

2. **הפעל את הפלאגין:**
   - WordPress Admin → פלאגינים → הפעל "EB Art Analytics Tracker"

3. **עדכן כתובת שרת (אם צריך):**
   - ערוך את הפלאגין, שורה 15
   - שנה `http://localhost:5000` לכתובת השרת שלך

4. **בקר ביצירות באתר:**
   - כל צפייה תירשם אוטומטית!

📚 **למדריך מפורט:** קרא `QUICK_START_REAL_ANALYTICS.md`

---

## 🧪 בדיקה

### בדוק שה-API עובד:

```powershell
cd "D:\web dev\eb art managment\server"
node test-analytics-endpoint.js
```

אם הכל תקין, תראה: `✅ עבר: 7/7`

### בדוק בדשבורד:

1. פתח http://localhost:3000
2. לך לטאב **"ניתוח"**
3. לחץ **"רענן"**
4. אמור לראות נתונים!

---

## 🛠️ טכנולוגיות

### Backend
- **Node.js** - שרת
- **Express** - API
- **MongoDB** - מסד נתונים
- **Mongoose** - ODM

### Frontend
- **React** - ממשק משתמש
- **Axios** - קריאות HTTP
- **CSS Modules** - עיצוב

### WordPress
- **PHP** - פלאגין
- **JavaScript** - tracking
- **AJAX** - העברת נתונים

---

## 📊 מבנה הנתונים

### מסד נתונים (MongoDB)

```javascript
{
  dataType: 'view-time',
  viewTime: {
    artworkId: 869,
    viewTime: 120,    // שניות
    views: 1,
    date: ISODate("2026-01-30")
  },
  rawData: { ... },
  createdAt: ISODate("2026-01-30T12:00:00Z")
}
```

```javascript
{
  dataType: 'shares',
  shares: {
    platform: 'facebook',
    count: 1,
    date: ISODate("2026-01-30")
  },
  rawData: { ... },
  createdAt: ISODate("2026-01-30T12:00:00Z")
}
```

---

## 🔧 הגדרות

### CORS

ב-`server/server.js` שורות 26-36:

```javascript
app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://ebartocp.com',  // הוסף את הדומיין שלך
    'http://ebartocp.com'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

### כתובת שרת בפלאגין

ב-`wordpress-plugin/ebart-analytics-tracker.php` שורה 15:

```php
private $api_url = 'http://localhost:5000/api/local-analytics';
```

---

## 🐛 פתרון בעיות

### "אין נתונים להצגה"
```powershell
node seed-analytics.js
```

### "Cannot connect to server"
```powershell
node server.js
```

### "CORS error"
הוסף את הדומיין שלך ל-`server.js` (ראה הגדרות)

### הפלאגין לא עובד
1. בדוק שהשרת רץ
2. פתח F12 בדפדפן וחפש שגיאות
3. קרא `INSTALL_REAL_TRACKING.md`

---

## 📚 מדריכים מפורטים

- **`START_HERE.md`** ⭐ - נקודת התחלה מומלצת
- **`QUICK_START_REAL_ANALYTICS.md`** - התחלה מהירה לנתונים אמיתיים
- **`INSTALL_REAL_TRACKING.md`** - התקנת פלאגין WordPress מפורטת
- **`ANALYTICS_SETUP_INSTRUCTIONS.md`** - הסבר על המערכת המקומית
- **`ANALYTICS_SOLUTION.md`** - הסבר על הבעיה והפתרון

---

## 🔒 אבטחה

- ✅ JWT Tokens לאימות
- ✅ CORS מוגדר
- ✅ Sanitization של קלט
- ✅ Rate limiting (מומלץ להוסיף בייצור)
- ⚠️ בסביבת ייצור, השתמש ב-HTTPS

---

## 🚀 שיפורים עתידיים

- [ ] גרפים וויזואליזציות (Chart.js / Recharts)
- [ ] התראות בזמן אמת
- [ ] דוחות אוטומטיים (שבועי/חודשי)
- [ ] ייצוא נתונים ל-Excel/PDF
- [ ] מעקב אחרי התנהגות משתמש (גלילה, קליקים)
- [ ] A/B testing
- [ ] Heat maps
- [ ] Integration עם Google Analytics

---

## 📝 רישיון

פרטי - EB Art © 2026

---

## 👨‍💻 תמיכה

אם יש בעיות או שאלות:
1. בדוק את הקונסול בדפדפן (F12)
2. בדוק את לוגי השרת Node.js
3. בדוק את לוגי WordPress
4. קרא את המדריכים המפורטים

---

## ✅ סטטוס

- ✅ Backend API - מוכן
- ✅ Frontend Dashboard - מוכן
- ✅ WordPress Plugin - מוכן
- ✅ נתוני דמה - מוכן
- ✅ מדריכים - מוכן
- ✅ סקריפטים אוטומטיים - מוכן

**המערכת מוכנה לשימוש! 🎉**

---

**בהצלחה! 🚀**
