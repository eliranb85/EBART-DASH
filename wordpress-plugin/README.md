# 📊 EB Art Analytics Tracker - WordPress Plugin

## תיאור

פלאגין WordPress למעקב אחרי צפיות ושיתופים של יצירות אמנות.

## תכונות

✅ מעקב אוטומטי אחרי זמן צפייה ביצירות  
✅ רישום שיתופים ברשתות חברתיות  
✅ כפתורי שיתוף מעוצבים  
✅ שליחת נתונים בזמן אמת למערכת ניהול  
✅ תמיכה ב-Facebook, Twitter, LinkedIn, WhatsApp

## התקנה

### דרך FTP:
1. העלה את התיקייה `ebart-analytics-tracker` ל-`/wp-content/plugins/`
2. הפעל את הפלאגין מדשבורד WordPress

### דרך WordPress Admin:
1. דחוס את התיקייה ל-ZIP
2. לך ל: פלאגינים → הוסף חדש → העלה פלאגין
3. בחר את קובץ ה-ZIP והעלה
4. הפעל את הפלאגין

## הגדרות

ערוך את `ebart-analytics-tracker.php` שורה 15:

```php
private $api_url = 'http://localhost:5000/api/local-analytics';
```

שנה את הכתובת לשרת Node.js שלך.

## דרישות

- WordPress 5.0+
- PHP 7.0+
- שרת Node.js עם ה-API של local-analytics

## תמיכה

קרא את [INSTALL_REAL_TRACKING.md](../INSTALL_REAL_TRACKING.md) להוראות מפורטות.

## רישיון

פרטי - EB Art

## גרסה

1.0.0
