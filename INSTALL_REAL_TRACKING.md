# 📊 הוראות התקנה - מעקב אחרי נתונים אמיתיים מהאתר

## 🎯 מה זה עושה?

הפלאגין `ebart-analytics-tracker.php` יעקוב אוטומטית אחרי:
- ✅ **צפיות** - כל פעם שמישהו נכנס ליצירה
- ✅ **זמן צפייה** - כמה זמן המשתמש צפה ביצירה
- ✅ **שיתופים** - כשמשתמש משתף ב-Facebook, Twitter, LinkedIn, WhatsApp

הנתונים נשלחים ישירות לשרת Node.js שלך ונשמרים ב-MongoDB.

---

## 🚀 שלב 1: העלה את הפלאגין ל-WordPress

### אופציה א': דרך FTP/cPanel

1. **התחבר ל-cPanel או FTP** של האתר `ebartocp.com`

2. **נווט לתיקיית הפלאגינים:**
   ```
   /public_html/wp-content/plugins/
   ```

3. **צור תיקייה חדשה:**
   ```
   /public_html/wp-content/plugins/ebart-analytics-tracker/
   ```

4. **העלה את הקובץ:**
   - העלה את `ebart-analytics-tracker.php` לתוך התיקייה החדשה

### אופציה ב': דרך דשבורד WordPress

1. **לחץ על הקובץ הימני על** `ebart-analytics-tracker.php`
2. **בחר "Compress to ZIP"** (או השתמש בתוכנה כמו WinRAR/7-Zip)
3. **היכנס לדשבורד WordPress:** https://ebartocp.com/wp-admin
4. **לך ל:** פלאגינים → הוסף חדש → העלה פלאגין
5. **בחר את קובץ ה-ZIP** והעלה
6. **לחץ "התקן עכשיו"**

---

## ⚙️ שלב 2: הפעל את הפלאגין

1. **היכנס לדשבורד WordPress:** https://ebartocp.com/wp-admin
2. **לך ל:** פלאגינים → פלאגינים מותקנים
3. **מצא:** "EB Art Analytics Tracker"
4. **לחץ:** "הפעל"

✅ זהו! הפלאגין פעיל!

---

## 🌐 שלב 3: וודא שהשרת Node.js רץ

הפלאגין שולח נתונים ל-`http://localhost:5000` - זה יעבוד רק אם השרת רץ על אותו מחשב.

### אם השרת על אותו מחשב כמו WordPress (localhost):
```powershell
cd "D:\web dev\eb art managment\server"
node server.js
```

### אם השרת על מחשב אחר או שרת מרוחק:

**עדכן את הכתובת בפלאגין:**

פתח את `ebart-analytics-tracker.php` ושנה שורה 15:
```php
// מ-:
private $api_url = 'http://localhost:5000/api/local-analytics';

// ל-:
private $api_url = 'http://YOUR-SERVER-IP:5000/api/local-analytics';
```

**דוגמאות:**
- שרת מקומי ברשת: `http://192.168.1.100:5000/api/local-analytics`
- שרת ענן: `http://your-domain.com:5000/api/local-analytics`
- אם השרת מאחורי Nginx/Apache: `https://api.ebartocp.com/local-analytics`

---

## 🔧 שלב 4: התאם את סוג הפוסט (אם צריך)

הפלאגין מחפש פוסטים מסוג `artworks` או `post`. אם הסוג שלך שונה:

**פתח את** `ebart-analytics-tracker.php` ושנה בשורות 31 ו-120:

```php
// מצא את:
if (!is_singular('artworks') && !is_singular('post')) {
    return;
}

// שנה ל-:
if (!is_singular('YOUR_POST_TYPE')) {
    return;
}
```

**איך לגלות את סוג הפוסט שלך:**
1. היכנס לדשבורד WordPress
2. לך ליצירות
3. ערוך יצירה
4. הסתכל ב-URL - תראה משהו כמו: `post_type=artworks`

---

## 📊 שלב 5: בדוק שזה עובד

### 1. פתח יצירה באתר
לך ל-https://ebartocp.com ופתח יצירה כלשהי

### 2. פתח את ה-Console (F12)
אמור לראות:
```
🎨 EB Art Analytics Tracker התחיל
⏱️ זמן צפייה: 45 שניות
✅ צפייה נרשמה: {success: true}
```

### 3. בדוק את הדשבורד
1. פתח את הדשבורד: http://localhost:3000
2. לך לטאב **"ניתוח"**
3. לחץ **"רענן"**
4. אמור לראות את הצפייה החדשה!

### 4. בדוק שיתופים
1. גלול למטה ביצירה
2. תראה כפתורי שיתוף
3. לחץ על אחד מהם
4. אמור לראות בקונסול: `✅ שיתוף נרשם`

---

## 🎨 שלב 6: התאמה אישית (אופציונלי)

### A. שנה את עיצוב כפתורי השיתוף

ערוך את ה-CSS בשורות 93-117 של הפלאגין

### B. הסתר כפתורי שיתוף

אם לא רוצה כפתורי שיתוף, הסר את השורות 145-147:
```php
// הערה על השורה הזו:
// add_filter('the_content', array($this, 'add_share_buttons'));
```

### C. עקוב גם אחרי עמודים רגילים

שנה:
```php
if (!is_singular('artworks')) {
    return;
}
```

ל-:
```php
if (!is_singular()) { // כל הסינגולרים (פוסטים, עמודים, וכו')
    return;
}
```

---

## 🐛 פתרון בעיות

### בעיה: "אין נתונים להצגה"

**פתרון 1:** בדוק שהשרת Node.js רץ
```powershell
cd "D:\web dev\eb art managment\server"
node server.js
```

**פתרון 2:** בדוק את הלוגים של WordPress
- לוגים ב-WordPress: `/wp-content/debug.log`
- חפש שורות עם "EB Art Analytics Error"

**פתרון 3:** בדוק CORS
- פתח את הקונסול באתר (F12)
- אם יש שגיאת CORS, עדכן את `server.js` להוסיף את הדומיין שלך

### בעיה: "Failed to fetch"

זה אומר שהשרת Node.js לא נגיש מהאתר.

**פתרון:**
1. אם השרת על localhost - ודא שהאתר WordPress גם על localhost
2. אם השרת מרוחק - עדכן את ה-URL בפלאגין
3. בדוק Firewall - ודא שפורט 5000 פתוח

### בעיה: הפלאגין לא מופיע ברשימה

**פתרון:**
1. ודא שהקובץ בתיקייה הנכונה: `/wp-content/plugins/ebart-analytics-tracker/`
2. ודא שיש Header בקובץ:
   ```php
   /**
    * Plugin Name: EB Art Analytics Tracker
    * ...
    */
   ```
3. בדוק שאין שגיאות PHP בקובץ

---

## 📈 מה הלאה?

### 1. צפה בנתונים בזמן אמת
- פתח את הדשבורד
- לך לטאב "ניתוח"
- לחץ "רענן" כדי לראות עדכונים

### 2. הוסף התראות
ניתן להוסיף התראות כשיצירה מקבלת הרבה צפיות

### 3. ייצא דוחות
השתמש ב-API להפיק דוחות חודשיים/שבועיים

### 4. שפר את ה-UI
הוסף גרפים וויזואליזציות לדשבורד

---

## 🎉 סיימנו!

עכשיו יש לך מעקב אמיתי אחרי צפיות ושיתופים באתר!

**בכל פעם שמישהו מבקר ביצירה, הנתונים נרשמים אוטומטית במערכת.**

---

## 📞 שאלות?

אם יש בעיות:
1. בדוק את הקונסול בדפדפן (F12)
2. בדוק את לוגי השרת Node.js
3. בדוק את לוגי WordPress

**זכור:** הפלאגין שולח נתונים רק כשיש צפייה אמיתית, לא בעריכה!
