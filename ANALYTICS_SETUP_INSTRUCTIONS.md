# 🎯 הוראות הפעלת מערכת Analytics מקומית

## ✅ מה עשינו?

יצרנו מערכת Analytics מקומית שעובדת **ללא תלות ב-WordPress**!

### קבצים שנוצרו/עודכנו:

1. **`server/routes/local-analytics.js`** - API חדש לניהול נתונים אנליטיים מקומיים
2. **`server/server.js`** - עודכן להכיר בנתיב החדש
3. **`ebart-dashboard/src/components/AnalyticsDashboard.js`** - עודכן להשתמש ב-API המקומי
4. **`server/seed-analytics.js`** - סקריפט להוספת נתוני דמה

---

## 🚀 איך להפעיל?

### שלב 1: הפעל את השרת

```powershell
cd "D:\web dev\eb art managment\server"
node server.js
```

אמור להופיע:
```
✅ Connected to MongoDB
✅ Local Analytics route loaded
🚀 Server listening on http://localhost:5000
```

### שלב 2: הזרע נתוני דמה (אופציונלי אבל מומלץ)

כדי לראות שהמערכת עובדת, הוסף נתוני דמה:

```powershell
cd "D:\web dev\eb art managment\server"
node seed-analytics.js
```

זה יוסיף:
- ✅ נתוני צפייה ל-20 יצירות
- ✅ 31 ימים של נתונים
- ✅ שיתופים ב-4 פלטפורמות

אם אתה רוצה למחוק נתונים קיימים לפני ההזרעה:
```powershell
node seed-analytics.js --clear
```

### שלב 3: הפעל את הדשבורד

```powershell
cd "D:\web dev\eb art managment\ebart-dashboard\ebart-dashboard"
npm start
```

### שלב 4: בדוק את טאב הניתוח

1. פתח את הדשבורד: http://localhost:3000
2. לחץ על טאב **"ניתוח"** 📊
3. אמור לראות נתונים!

---

## 📊 מה ה-API מספק?

### נקודות קצה (Endpoints):

#### 1. סטטיסטיקות כלליות
```
GET /api/local-analytics/stats
```
מחזיר:
- סה"כ צפיות
- זמן צפייה כולל וממוצע
- מספר יצירות ייחודיות
- שיתופים לפי פלטפורמה

#### 2. יצירות הכי נצפות
```
GET /api/local-analytics/top/view-time?limit=10
```
מחזיר את 10 היצירות עם הכי הרבה צפיות

#### 3. נתוני יצירה ספציפית
```
GET /api/local-analytics/artwork/:id
```
מחזיר נתונים אנליטיים ליצירה בודדת

#### 4. זמן צפייה לפי תאריכים
```
GET /api/local-analytics/view-time?date_from=2026-01-01&date_to=2026-01-31
```
מחזיר נתוני צפייה בטווח תאריכים

#### 5. שיתופים
```
GET /api/local-analytics/shares?platform=facebook
```
מחזיר נתוני שיתופים לפי פלטפורמה

#### 6. רישום צפייה חדשה
```
POST /api/local-analytics/track/view
Body: { "artworkId": 123, "viewTime": 45 }
```
רושם צפייה חדשה (לשימוש עתידי)

#### 7. רישום שיתוף
```
POST /api/local-analytics/track/share
Body: { "artworkId": 123, "platform": "facebook" }
```
רושם שיתוף חדש

---

## 🎨 איך לעקוב אחרי צפיות באתר (שלב מתקדם)

אם אתה רוצה לעקוב אוטומטית אחרי צפיות ביצירות באתר ה-WordPress, הוסף את הקוד הזה לתבנית של היצירות:

### JavaScript לאתר WordPress:

```javascript
<script>
(function() {
  // רק עבור עמודי יצירות
  if (typeof artworkId === 'undefined') return;
  
  let startTime = Date.now();
  
  // כשעוזבים את העמוד, שלח את זמן הצפייה
  window.addEventListener('beforeunload', function() {
    let viewTime = Math.floor((Date.now() - startTime) / 1000);
    
    // שלח ל-API שלך
    fetch('http://localhost:5000/api/local-analytics/track/view', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        artworkId: artworkId,
        viewTime: viewTime
      }),
      keepalive: true // חשוב! כדי שהבקשה תישלח גם אחרי סגירת העמוד
    });
  });
})();
</script>
```

**שים לב:** זה ידרוש הגדרת CORS בשרת לאפשר בקשות מהאתר שלך.

---

## 🔧 בעיות נפוצות

### בעיה: "Cannot find module './routes/local-analytics'"
**פתרון:** ודא שהקובץ `server/routes/local-analytics.js` נוצר בהצלחה

### בעיה: "אין נתונים להצגה"
**פתרון:** הפעל את סקריפט ההזרעה:
```powershell
node seed-analytics.js
```

### בעיה: השרת לא עולה
**פתרון:** 
1. בדוק ש-MongoDB פועל
2. בדוק שהקובץ `.env` מוגדר נכון
3. הפעל את השרת מחדש

---

## 🎯 שלבים הבאים

### 1. הוסף נתונים אמיתיים
במקום נתוני דמה, הוסף tracking אמיתי באתר

### 2. הוסף גרפים
השתמש בספרייה כמו `Chart.js` או `Recharts` להוסיף גרפים יפים

### 3. התראות
הוסף התראות כשיצירה מסוימת מקבלת הרבה צפיות

### 4. דוחות מתקדמים
צור דוחות שבועיים/חודשיים אוטומטיים

---

## 📞 עזרה נוספת

אם יש בעיות או שאלות, בדוק:
- לוגים של השרת (`console.log`)
- לוגים של הדשבורד (F12 → Console)
- MongoDB Compass לראות את הנתונים

---

**סיימנו! עכשיו יש לך מערכת Analytics מלאה ועובדת! 🎉**
