@echo off
REM הרצת האפליקציה מהטרמינל כדי לראות הודעות שגיאה
REM הפעל קודם את המתקין, ואז הפעל את הקובץ הזה

set "APP_PATH=%LOCALAPPDATA%\Programs\eBart Art Management\eBart Art Management.exe"
if not exist "%APP_PATH%" (
    echo לא נמצא: %APP_PATH%
    echo נסה למצוא את הנתיב ההתקנה שלך
    pause
    exit /b 1
)

echo מפעיל את האפליקציה... (שגיאות יוצגו כאן)
echo.
"%APP_PATH%"
pause
