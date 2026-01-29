# 🎨 מדריך: אחסון יצירות בגוגל קלאוד

## ✅ מה הוקם?

יצרתי עבורך מערכת מלאה לניהול אחסון יצירות אמנות ב-Google Cloud Storage עם היכולות הבאות:

### 🌟 תכונות עיקריות:

1. **העלאת תמונות** - העלה יצירות אמנות לענן בקלות
2. **צפייה בגלריה** - רשת תמונות מעוצבת של כל היצירות
3. **מחיקת קבצים** - מחק קבצים שאינם נחוצים יותר
4. **קישורים זמניים** - צור קישורים מאובטחים לשיתוף עם לקוחות (תוקף: 7 ימים)
5. **העתקה ללוח** - העתק קישורים בקליק אחד
6. **תצוגה מקדימה** - ראה תמונה לפני ההעלאה
7. **קטגוריות** - סווג יצירות לפי סוג (ציור, פיסול, צילום וכו')

---

## 📁 מבנה הקבצים החדשים

### Backend (שרת):
```
server/
├── routes/
│   └── google-storage.js       # ניהול כל הפעולות ב-GCS
└── keys/
    └── ebart-managment-0ed97542da63.json  # Credentials (קיים)
```

### Frontend (לקוח):
```
ebart-dashboard/ebart-dashboard/src/
├── components/
│   ├── GoogleStorage.js        # קומפוננטת הממשק
│   └── GoogleStorage.css       # עיצוב
└── services/
    └── googleStorageService.js # תקשורת עם השרת
```

---

## 🚀 איך להשתמש?

### 1. גש לטאב החדש
- פתח את האפליקציה
- לחץ על **"יצירות"** בתפריט העליון
- בחר **"אחסון בענן ☁️"**

### 2. העלאת יצירה
1. לחץ על **"בחר קובץ תמונה"**
2. בחר תמונה מהמחשב שלך (עד 10MB)
3. הוסף תיאור (אופציונלי)
4. בחר קטגוריה
5. לחץ **"העלה לענן"**

### 3. שיתוף עם לקוחות
- לחץ על **"📋 העתק קישור"** ליד התמונה
- שלח את הקישור ללקוח (תוקף: 7 ימים)
- אחרי 7 ימים, לחץ על **"🔗 קישור חדש"** ליצירת קישור חדש

### 4. מחיקת קובץ
- לחץ על **"🗑️ מחק"** ליד התמונה
- אשר את המחיקה

---

## 🔧 הגדרות טכניות

### Google Cloud Storage
- **Bucket Name**: `ebart-artworks-storage`
- **Project ID**: `ebart-managment`
- **Service Account**: `ebart-storage-sa@ebart-managment.iam.gserviceaccount.com`

### מגבלות
- גודל מקסימלי לקובץ: **10MB**
- פורמטים נתמכים: **JPEG, PNG, GIF, WEBP**
- תוקף קישורים: **7 ימים** (ניתן לחדש)

---

## 📋 API Endpoints

השרת חושף את ה-endpoints הבאים:

```
GET    /api/google-storage/test              # בדיקת חיבור
GET    /api/google-storage/files             # קבלת רשימת קבצים
POST   /api/google-storage/upload            # העלאת קובץ חדש
DELETE /api/google-storage/files/:filename   # מחיקת קובץ
GET    /api/google-storage/files/:filename/url  # יצירת קישור זמני
```

---

## 🎯 דוגמאות שימוש

### בדיקת חיבור (דפדפן/Postman):
```
GET http://localhost:5000/api/google-storage/test
```

תגובה מצופה:
```json
{
  "status": "success",
  "message": "✅ החיבור ל-Google Cloud Storage פעיל",
  "bucket": "ebart-artworks-storage",
  "location": "US",
  "storageClass": "STANDARD"
}
```

### העלאת קובץ (JavaScript):
```javascript
const formData = new FormData();
formData.append('file', fileInput.files[0]);
formData.append('description', 'יצירה מרהיבה');
formData.append('category', 'painting');

const response = await fetch('http://localhost:5000/api/google-storage/upload', {
  method: 'POST',
  body: formData
});

const data = await response.json();
console.log('קובץ הועלה:', data.file.url);
```

---

## 🔐 אבטחה

- ✅ הקישורים הם **signed URLs** - מאובטחים ומוגבלים בזמן
- ✅ רק תמונות יכולות להיות מועלות (בדיקת MIME type)
- ✅ גודל הקבצים מוגבל ל-10MB
- ✅ ה-credentials נשמרים בצד השרת בלבד

---

## ⚙️ הרצה והפעלה

### התקנת תלויות (אם נדרש):
```bash
cd server
npm install @google-cloud/storage multer

cd ../ebart-dashboard/ebart-dashboard
npm install
```

### הפעלת השרת:
```bash
cd server
node server.js
```

### הפעלת הלקוח:
```bash
cd ebart-dashboard/ebart-dashboard
npm start
```

---

## 🐛 פתרון בעיות

### שגיאה: "Bucket not found"
- ודא שה-bucket `ebart-artworks-storage` קיים ב-Google Cloud Console
- בדוק שה-Service Account יש לו הרשאות לגשת ל-bucket

### שגיאה: "Permission denied"
- בדוק שקובץ ה-credentials תקין
- ודא שה-Service Account יש לו את התפקיד: `Storage Object Admin`

### שגיאה בהעלאת קבצים גדולים
- הגבר את המגבלה ב-`google-storage.js`:
```javascript
limits: {
  fileSize: 20 * 1024 * 1024, // שנה ל-20MB
}
```

---

## 📞 תמיכה

אם יש בעיות:
1. בדוק את ה-console בדפדפן (F12)
2. בדוק את הלוגים של השרת
3. בדוק ש-bucket קיים ב-GCS Console
4. ודא שהשירות פעיל: `http://localhost:5000/api/google-storage/test`

---

## 🎨 התאמה אישית

### שינוי משך תוקף הקישורים:
ב-`google-storage.js`:
```javascript
expires: Date.now() + 14 * 24 * 60 * 60 * 1000, // שנה ל-14 ימים
```

### הוספת קטגוריות חדשות:
ב-`GoogleStorage.js`:
```javascript
<option value="sculpture">פיסול</option>
<option value="digital">דיגיטלי</option>
<option value="mixed-media">מדיה מעורבת</option> // הוסף כאן
```

---

## ✨ תכונות עתידיות מומלצות

- 📊 **דוחות שימוש** - כמה נפח אחסון נצרך
- 🔍 **חיפוש מתקדם** - חיפוש לפי תיאור, קטגוריה, תאריך
- 🗂️ **תיקיות** - ארגון קבצים בתיקיות
- 📥 **הורדה מרובה** - הורדת מספר קבצים ביחד
- 🎨 **עריכת תמונות** - חיתוך, סיבוב, סינון
- 📧 **שליחה באימייל** - שלח קישור ישירות ללקוח

---

**הצלחה! 🎉**

המערכת שלך מוכנה לשימוש. כל היצירות שלך כעת יכולות להיות מאוחסנות בענן ולהיות משותפות בקלות עם לקוחות!
