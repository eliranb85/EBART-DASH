@echo off
chcp 65001 >nul
title EB Art Management - Launcher

echo.
echo 🚀 מפעיל את אפליקציית EB Art Management...
echo.

REM קבלת נתיב הבסיס של הפרויקט
set "PROJECT_ROOT=%~dp0"

REM נתיבים
set "SERVER_PATH=%PROJECT_ROOT%server"
set "FRONTEND_PATH=%PROJECT_ROOT%ebart-dashboard\ebart-dashboard"

REM בדיקה שהתיקיות קיימות
if not exist "%SERVER_PATH%" (
    echo ❌ שגיאה: תיקיית השרת לא נמצאה: %SERVER_PATH%
    pause
    exit /b 1
)

if not exist "%FRONTEND_PATH%" (
    echo ❌ שגיאה: תיקיית הפרונטאנד לא נמצאה: %FRONTEND_PATH%
    pause
    exit /b 1
)

REM הפעלת השרת בחלון חדש
echo 📡 מפעיל שרת...
start "EB Art - Server" cmd /k "cd /d "%SERVER_PATH%" && echo 🚀 Server Starting... && node server.js"

REM המתנה קצרה
timeout /t 2 /nobreak >nul

REM הפעלת הפרונטאנד בחלון חדש
echo 🎨 מפעיל פרונטאנד...
start "EB Art - Frontend" cmd /k "cd /d "%FRONTEND_PATH%" && echo 🚀 Frontend Starting... && npm start"

echo.
echo ✅ השרת והפרונטאנד מופעלים!
echo.
echo השרת זמין ב: http://localhost:5000
echo הפרונטאנד זמין ב: http://localhost:3000
echo.
echo ניתן לסגור חלון זה - השרת והפרונטאנד ממשיכים לרוץ בחלונות נפרדים.
echo.

timeout /t 3 /nobreak >nul


