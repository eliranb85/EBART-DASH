@echo off
chcp 65001 >nul
echo.
echo ========================================
echo 🚀 מערכת Analytics - הפעלה אוטומטית
echo ========================================
echo.

echo 📋 בודק מצב המערכת...
echo.

REM בדיקה אם MongoDB רץ
tasklist /FI "IMAGENAME eq mongod.exe" 2>NUL | find /I /N "mongod.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo ✅ MongoDB פועל
) else (
    echo ⚠️ MongoDB לא פועל
    echo    אם אתה משתמש ב-MongoDB Atlas, זה בסדר
)

echo.
echo 🔧 בוחר פעולה...
echo.
echo אפשרויות:
echo [1] הפעל שרת + הוסף נתוני דמה + פתח דשבורד
echo [2] רק הפעל שרת
echo [3] הוסף נתוני דמה בלבד
echo [4] בדוק ש-API עובד
echo [5] פתח הוראות התקנה
echo [0] יציאה
echo.

set /p choice="בחר אפשרות (1-5): "

if "%choice%"=="1" goto full_start
if "%choice%"=="2" goto start_server
if "%choice%"=="3" goto seed_data
if "%choice%"=="4" goto test_api
if "%choice%"=="5" goto open_docs
if "%choice%"=="0" goto end

echo ❌ בחירה לא חוקית
goto end

:full_start
echo.
echo 📊 מתחיל מערכת מלאה...
echo.

echo [1/4] 🔄 מוחק נתונים ישנים...
cd server
node seed-analytics.js --clear
echo.

echo [2/4] 🌱 מוסיף נתוני דמה חדשים...
node seed-analytics.js
echo.

echo [3/4] 🧪 בודק ש-API עובד...
timeout /t 2 >nul
node test-analytics-endpoint.js
echo.

echo [4/4] 🚀 מפעיל שרת ודשבורד...
echo.
echo ⚠️ שני חלונות חדשים ייפתחו:
echo    1. שרת Node.js (http://localhost:5000)
echo    2. דשבורד React (http://localhost:3000)
echo.
pause

REM פתיחת שרת בחלון חדש
start "EB Art Server" cmd /k "cd /d "%~dp0server" && node server.js"

REM המתנה שהשרת יעלה
timeout /t 3 >nul

REM פתיחת דשבורד בחלון חדש
start "EB Art Dashboard" cmd /k "cd /d "%~dp0ebart-dashboard\ebart-dashboard" && npm start"

echo.
echo ✅ המערכת הופעלה!
echo.
echo 📊 לחץ על טאב "ניתוח" בדשבורד כדי לראות את הנתונים
echo.
goto end

:start_server
echo.
echo 🚀 מפעיל שרת בלבד...
cd server
node server.js
goto end

:seed_data
echo.
echo 🌱 מוסיף נתוני דמה...
echo.
echo האם למחוק נתונים קיימים? (Y/N)
set /p clear_choice="בחירה: "

cd server
if /i "%clear_choice%"=="Y" (
    node seed-analytics.js --clear
) else (
    node seed-analytics.js
)

echo.
echo ✅ נתונים נוספו בהצלחה!
echo    עכשיו הפעל את השרת והדשבורד כדי לראות אותם
echo.
goto end

:test_api
echo.
echo 🧪 בודק ש-API עובד...
cd server
node test-analytics-endpoint.js
echo.
pause
goto end

:open_docs
echo.
echo 📚 פותח מדריכים...
echo.
start "" "START_HERE.md"
start "" "QUICK_START_REAL_ANALYTICS.md"
echo.
echo ✅ המדריכים נפתחו!
echo.
goto end

:end
echo.
echo 👋 להתראות!
echo.
pause
