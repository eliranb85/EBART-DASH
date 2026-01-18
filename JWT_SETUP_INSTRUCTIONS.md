# הוראות הגדרת JWT Auth בוורדפרס

## בעיה
התוסף JWT Auth לא מוגדר נכון, ולכן הסנכרון לא עובד.

## פתרון

### שלב 1: העתק את ה-Secret Key
1. היכנס ל-WordPress Admin
2. לך ל-Settings > JWT Auth
3. העתק את הקוד שמופיע תחת "Configuration"
   - זה נראה כך: `define('JWT_AUTH_SECRET_KEY', '...');`

### שלב 2: הוסף את הקוד ל-wp-config.php
1. פתח את קובץ `wp-config.php` בשורש האתר (דרך FTP/cPanel/File Manager)
2. מצא את השורה: `/* That's all, stop editing! Happy publishing. */`
3. **לפני** השורה הזו, הוסף את השורה שהעתקת:
   ```php
   define('JWT_AUTH_SECRET_KEY', 'הקוד_שהעתקת_כאן');
   ```
4. שמור את הקובץ

### שלב 3: הפעל CORS Support
1. חזור ל-Settings > JWT Auth
2. הפעל את "Enable CORS Support"
3. שמור

### שלב 4: בדוק שהכל עובד
1. רענן את דף ההגדרות של JWT Auth
2. כל הסטטוסים צריכים להיות ירוקים:
   - ✅ Secret Key: Configured
   - ✅ CORS Support: Enabled
   - ✅ Authentication Endpoints: Active
   - ✅ Token Standard: RFC 7519 Compliant

### שלב 5: נסה שוב את הסנכרון
1. חזור לדשבורד
2. לחץ על "🔄 סנכרן מוורדפרס"
3. הסנכרון אמור לעבוד עכשיו!

## הערות חשובות
- **אל תשתף את ה-Secret Key בפומבי!**
- אם אתה משנה את ה-Secret Key, תצטרך לעדכן את כל הטוקנים
- אם יש לך גישה ל-wp-config.php דרך cPanel/FTP, זה הכי קל

## אם עדיין לא עובד
1. ודא שהקוד נוסף נכון ל-wp-config.php
2. ודא שאין שגיאות syntax בקובץ
3. נסה ליצור טוקן חדש דרך jwtLogin.js
4. בדוק את ה-logs של השרת






