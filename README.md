# EB Art Management System

מערכת ניהול יצירות אמנות מקצועית ומתקדמת עם ממשק משתמש מודרני ונגיש.

## 🎨 תכונות עיקריות

- **ניהול יצירות אמנות** - הוספה, עריכה, מחיקה וניהול מלא של יצירות
- **סנכרון עם WordPress** - סנכרון אוטומטי של יצירות מהוורדפרס
- **ממשק AI** - שיחה חכמה עם AI לניהול וייעוץ על יצירות
- **ניתוח תמונות** - ניתוח תמונות יצירות באמצעות AI
- **יצירת תמונות** - יצירת תמונות באמצעות AI
- **ניהול קטגוריות** - ארגון יצירות לפי קטגוריות
- **אנליטיקס** - דוחות וסטטיסטיקות מתקדמות
- **ניהול משימות** - מערכת משימות מובנית
- **לוח שנה** - תצוגת אירועים בלוח שנה
- **ניהול סיסמאות** - מערכת ניהול סיסמאות מאובטחת
- **אינסטגרם פיד** - הצגת פיד אינסטגרם
- **עיצוב מקצועי ונגיש** - עיצוב מודרני עם תמיכה מלאה בנגישות (WCAG AA)

## 🛠️ טכנולוגיות

### Frontend
- React
- CSS3 עם Custom Properties
- Dark Mode Support
- Responsive Design

### Backend
- Node.js
- Express
- MongoDB
- JWT Authentication
- Python (AI Services)

## 📦 התקנה

### דרישות מוקדמות
- Node.js (v14 ומעלה)
- MongoDB
- Python 3.8+ (לשירותי AI)
- npm או yarn

### שלבי התקנה

1. **שכפול הפרויקט**
```bash
git clone <repository-url>
cd "eb art managment"
```

2. **התקנת תלויות Backend**
```bash
cd server
npm install
```

3. **התקנת תלויות Frontend**
```bash
cd ../ebart-dashboard/ebart-dashboard
npm install
```

4. **הגדרת משתני סביבה**
צור קובץ `.env` בתיקיית `server/` עם ההגדרות הבאות:
```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
WORDPRESS_URL=your_wordpress_url
PORT=5000
```

5. **הרצת השרת**
```bash
cd server
npm start
```

6. **הרצת ה-Frontend** (טרמינל נפרד)
```bash
cd ebart-dashboard/ebart-dashboard
npm start
```

האפליקציה תהיה זמינה בכתובת: `http://localhost:3000`

## 🚀 שימוש

### הפעלה מהירה
השתמש בסקריפטים המובנים:
- Windows: `start-app.bat`
- PowerShell: `start-app.ps1`

### תכונות עיקריות

1. **ניהול יצירות** - לחץ על הלשונית "יצירות" כדי להוסיף, לערוך או למחוק יצירות
2. **סנכרון** - השתמש בלשונית "סנכרון" לסנכרן יצירות מוורדפרס
3. **AI Chat** - לשיחה חכמה עם AI על היצירות שלך
4. **אנליטיקס** - צפה בדוחות וסטטיסטיקות בלשונית "אנליטיקס"

## 🎨 עיצוב ונגישות

המערכת כוללת:
- עיצוב מודרני ומקצועי
- תמיכה מלאה בנגישות (WCAG AA compliance)
- מצבי Focus ברורים לניווט במקלדת
- ניגודיות צבעים משופרת
- תמיכה ב-Dark Mode
- עיצוב רספונסיבי

## 📝 מבנה הפרויקט

```
eb art managment/
├── ebart-dashboard/          # Frontend React App
│   └── ebart-dashboard/
│       ├── src/
│       │   ├── components/   # רכיבי React
│       │   ├── services/     # שירותי API
│       │   └── contexts/     # React Contexts
│       └── public/
├── server/                   # Backend Node.js
│   ├── routes/              # נתיבי API
│   ├── models/              # מודלי MongoDB
│   ├── controllers/         # בקרים
│   ├── services/            # שירותים
│   └── config/              # הגדרות
└── README.md
```

## 🔐 אבטחה

- JWT Authentication
- הצפנת סיסמאות
- Validations מלאות
- Audit Logs

## 📄 רישיון

פרויקט זה הוא פרטי.

## 👤 מפתח

Eliran Bar On

## 📧 יצירת קשר

eliranbaron102@gmail.com

---

**גרסה**: 1.0.0  
**עודכן לאחרונה**: ינואר 2025

