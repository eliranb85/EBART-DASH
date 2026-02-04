# 🎨 תיקון: זיהוי כותרות יצירות מ-Elementor

## 🔍 הבעיה שתוקנה:

**לפני התיקון:**
- ✅ המערכת תיעדה זמן צפייה
- ❌ הכותרת הופיעה כ-"יצירה לא ידועה"
- ❌ לא זיהתה כותרות מ-Elementor

**אחרי התיקון:**
- ✅ המערכת מזהה כותרות מ-Elementor
- ✅ מחפשת ב-3 מקומות: Elementor, Title tag, og:title
- ✅ מציגה את השם האמיתי של היצירה

---

## 🔧 מה שונה בקוד:

### 1. חילוץ כותרת מ-DOM

הקוד עכשיו מחפש את הכותרת במספר מקומות:

```javascript
// 1. Elementor heading (כמו שלך)
.elementor-heading-title, h2.elementor-heading-title

// 2. כותרות רגילות
h1.entry-title, h1.artwork-title

// 3. Title tag
document.title

// 4. מטא תג
meta[property="og:title"]
```

### 2. המתנה לטעינת Elementor

הקוד מחכה שהדף ייטען לגמרי לפני שהוא מחלץ את הכותרת:

```javascript
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTracking);
} else {
    initTracking();
}
```

---

## 📤 איך להשתמש:

### שלב 1: העלה את הפלאגין המעודכן

```
D:\web dev\eb art managment\wordpress-plugin\ebart-analytics-tracker.php
→
wp-content/plugins/ebart-analytics-tracker/ebart-analytics-tracker.php
```

### שלב 2: כבה והפעל את הפלאגין

```
WordPress Admin → פלאגינים → כבה "EB Art Analytics Tracker" → הפעל
```

### שלב 3: נקה Cache (חשוב!)

אם יש לך פלאגין cache (WP Rocket, W3 Total Cache, וכו'):
1. נקה את ה-Cache של האתר
2. נקה את ה-Cache של הדפדפן (`Ctrl + Shift + R`)

### שלב 4: בדיקה

1. פתח עמוד יצירה באתר שלך
2. פתח Console (F12)
3. תראה:
   ```
   🎨 EB Art Analytics Tracker התחיל
   📍 יצירה: PTSD – דיוקן רגשי עכשווי של סערה פנימית
   ```
4. המתן 10 שניות וסגור את העמוד
5. תראה:
   ```
   ⏱️ זמן צפייה: 10 שניות עבור "PTSD – דיוקן רגשי עכשווי של סערה פנימית"
   ✅ צפייה נרשמה: {success: true, data: {...}}
   ```

---

## 🧪 דוגמה מהאתר שלך:

### עמוד היצירה:
```html
<h2 class="elementor-heading-title elementor-size-default">
    PTSD – דיוקן רגשי עכשווי של סערה פנימית
</h2>
```

### מה שיישמר ב-MongoDB:
```json
{
  "artworkId": 123,
  "artworkTitle": "PTSD – דיוקן רגשי עכשווי של סערה פנימית",
  "artworkUrl": "https://ebartocp.com/gallery-artwork/ptsd-...",
  "viewTime": 30,
  "timestamp": "2026-01-30T07:00:00.000Z"
}
```

---

## ✅ תוצאה:

| **לפני** | **אחרי** |
|---------|---------|
| ❌ יצירה לא ידועה | ✅ PTSD – דיוקן רגשי עכשווי של סערה פנימית |
| ❌ לא תומך ב-Elementor | ✅ תומך ב-Elementor |
| ❌ רק כותרת WordPress | ✅ כל סוגי הכותרות |

---

## 🐛 פתרון בעיות:

### עדיין מקבל "יצירה לא ידועה"?

1. **בדוק בקונסול:**
   ```javascript
   document.querySelector('.elementor-heading-title')
   ```
   אם זה `null` - הכותרת לא נמצאת או השם שונה

2. **מצא את האלמנט הנכון:**
   - לחץ F12
   - לחץ על ה-Selector (חץ למעלה)
   - לחץ על הכותרת
   - תראה את ה-class או ה-id
   - עדכן את השורה 71 בפלאגין:
   ```javascript
   const elementorTitle = document.querySelector('הסלקטור שמצאת');
   ```

3. **בדוק ש-Elementor נטען:**
   פתח Console ובדוק:
   ```javascript
   console.log(document.readyState); // should be "complete"
   ```

---

## 📊 לוגים של השרת:

כשיצירה נצפית, תראה בלוגים:
```
🎨 צפייה ביצירה נרשמה: "PTSD – דיוקן רגשי עכשווי של סערה פנימית" (30s)
```

במקום:
```
🎨 צפייה ביצירה נרשמה: "יצירה לא ידועה" (30s)
```

---

**כל הכבוד! המערכת שלך עכשיו מזהה יצירות Elementor בצורה מושלמת!** 🎉
