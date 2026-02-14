# איך להגיע לדומיין של הטונל

הדומיין **לא קבוע** – הוא מופיע **בטרמינל** כשמפעילים את Cloudflare Tunnel.

---

## שלב 1: הפעל את השרת (אם עדיין לא רץ)

```powershell
cd "d:\web dev\eb art managment\server"
node server.js
```

השאר את החלון פתוח.

---

## שלב 2: הפעל את הטונל

**פתח חלון PowerShell/Terminal חדש** והרץ:

```powershell
cloudflared tunnel --url http://localhost:5000
```

---

## שלב 3: העתק את הדומיין

ב**אותו חלון** שבו הרצת את `cloudflared` יופיעו שורות כמו:

```
INF +--------------------------------------------------------------------------------------------+
INF |  Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):  |
INF |  https://מישהו-אקראי.trycloudflare.com                                                     |
INF +--------------------------------------------------------------------------------------------+
```

**העתק את הכתובת המלאה** (כולל `https://`), למשל:
```
https://illinois-counters-matthew-doctor.trycloudflare.com
```

זו **כתובת הבסיס** – בלי `/api/...` בסוף.

---

## איפה להשתמש בדומיין

| שימוש | איפה להזין |
|--------|-------------|
| **תוכן דף באתר** (פלאגין EB Art תוכן דף) | וורדפרס → **הגדרות → EB Art תוכן דף** → שדה "כתובת שרת ה-API" → הדבק: `https://xxxxx.trycloudflare.com` |
| **Analytics** (אם משתמש באותו טונל) | בקובץ `wordpress-plugin/ebart-analytics-tracker.php` בשורה עם `$api_url` – בסוף ה-URL: `.../api/local-analytics` |

---

## חשוב

- **אל תסגור** את חלון ה-`cloudflared` – כל עוד הוא פתוח, הדומיין פעיל.
- בכל **הפעלה מחדש** של `cloudflared tunnel --url ...` ייתכן שתקבל **דומיין חדש** (במצב Quick Tunnel). אחרי שתקבל דומיין חדש, עדכן שוב בווורדפרס/בפלאגין.
- לבדיקה: פתח בדפדפן  
  `https://הדומיין-שהעתקת/api/page-content/main`  
  – אמור להופיע JSON עם התוכן.

---

## הפעלה מהירה (סקריפט)

אפשר להריץ את `start-tunnel.ps1` מהתיקיית הפרויקט – הוא יפתח חלון עם הטונל. **העתק את ה-URL מאותו חלון.**
