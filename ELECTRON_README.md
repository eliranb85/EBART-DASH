# eBart Art Management – אפליקציית Electron

הפרויקט מוכן לריצה כאפליקציית דסקטופ עם Electron ויצירת קובץ התקנה ל-Windows.

## דרישות מקדימות

- Node.js (גרסה 18 או חדשה יותר)
- MongoDB (לצורך השרת)
- קובץ `.env` בתיקיית `server` עם כל משתני הסביבה (MONGO_URI וכו')

## התקנה

משורש הפרויקט:

```bash
npm run install:all
```

או ידנית:

```bash
npm install
cd server && npm install && cd ..
cd ebart-dashboard/ebart-dashboard && npm install && cd ../..
```

## הרצה במצב פיתוח

1. **בנה את הדשבורד (React) פעם אחת:**

   ```bash
   npm run build:react
   ```

2. **הרץ את אפליקציית Electron:**

   ```bash
   npm run electron:dev
   ```

האפליקציה תעלה חלון Electron, תפעיל את השרת ברקע ותטען את הממשק ב־`http://localhost:5000`.

## בניית קובץ התקנה (Windows)

```bash
npm run electron:build:win
```

קובץ ההתקנה ייווצר ב:

```
dist/
└── eBart Art Management Setup 1.0.0.exe
```

**תכונות המתקין:**
- התקנה לא One-Click – ניתן לבחור תיקיית התקנה
- קיצור דרך בשולחן העבודה
- קיצור דרך בתפריט התחל
- תמיכה בהרשאות מנהל (אם נדרש)

## הרצה אחרי התקנה

לאחר ההתקנה:

1. **וודא ש־MongoDB רץ** על המחשב (או השתמש ב-MongoDB Atlas)
2. **קובץ .env (אופציונלי):** אם צריך הגדרות מיוחדות, צור קובץ `.env` בתיקייה:
   ```
   %LOCALAPPDATA%\Programs\eBart Art Management\resources\server\.env
   ```
   עם תוכן לדוגמה:
   ```
   MONGO_URI=mongodb://localhost:27017/ebart
   ```
3. הפעל את האפליקציה מהשולחן העבודה או מתפריט התחל

### אם האפליקציה לא עולה

- **תיבת שגיאה:** אם מופיעה תיבת דיאלוג עם הודעת שגיאה – קרא אותה, היא תציין את הבעיה
- **הרצה עם לוגים:** הפעל `run-installed-app-debug.bat` מהטרמינל כדי לראות את השגיאות
- **MongoDB:** וודא ש־MongoDB מותקן ורץ (למשל `mongod` בפקודה נפרדת)

## מבנה הפרויקט

- **`package.json`** – סקריפטים ל-Electron ובניית התקנה
- **`electron/main.js`** – תהליך ראשי: מפעיל את שרת Express ופותח חלון
- **`server/server.js`** – מותאם להפעלה מ-Electron
- **`electron-builder`** – בניית קובץ התקנה NSIS ל-Windows

## הערות

- קבצי `keys` ו-`.env` לא נכללים במתקין מטעמי אבטחה
- לאייקון מותאם: החלף את `logo512.png` ב־`ebart-dashboard/ebart-dashboard/public/`
