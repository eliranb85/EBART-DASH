# סקריפט להפעלת השרת והפרונטאנד
# PowerShell script to start server and frontend

Write-Host "🚀 מפעיל את אפליקציית EB Art Management..." -ForegroundColor Green
Write-Host ""

# קבלת נתיב הבסיס של הפרויקט
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

# נתיב לשרת
$serverPath = Join-Path $projectRoot "server"
$serverScript = Join-Path $serverPath "server.js"

# נתיב לפרונטאנד
$frontendPath = Join-Path $projectRoot "ebart-dashboard\ebart-dashboard"

# בדיקה שהתיקיות קיימות
if (-not (Test-Path $serverPath)) {
    Write-Host "❌ שגיאה: תיקיית השרת לא נמצאה: $serverPath" -ForegroundColor Red
    Read-Host "לחץ Enter כדי לסגור"
    exit 1
}

if (-not (Test-Path $frontendPath)) {
    Write-Host "❌ שגיאה: תיקיית הפרונטאנד לא נמצאה: $frontendPath" -ForegroundColor Red
    Read-Host "לחץ Enter כדי לסגור"
    exit 1
}

# הפעלת השרת בחלון חדש
Write-Host "📡 מפעיל שרת..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$serverPath'; Write-Host '🚀 Server Starting...' -ForegroundColor Green; node server.js" -WindowStyle Normal

# המתנה קצרה לפני הפעלת הפרונטאנד
Start-Sleep -Seconds 2

# הפעלת הפרונטאנד בחלון חדש
Write-Host "🎨 מפעיל פרונטאנד..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendPath'; Write-Host '🚀 Frontend Starting...' -ForegroundColor Green; npm start" -WindowStyle Normal

Write-Host ""
Write-Host "✅ השרת והפרונטאנד מופעלים!" -ForegroundColor Green
Write-Host ""
Write-Host "השרת זמין ב: http://localhost:5000" -ForegroundColor Yellow
Write-Host "הפרונטאנד זמין ב: http://localhost:3000" -ForegroundColor Yellow
Write-Host ""
Write-Host "ניתן לסגור חלון זה - השרת והפרונטאנד ממשיכים לרוץ בחלונות נפרדים." -ForegroundColor Gray
Write-Host ""

# המתנה קצרה כדי שהמשתמש יוכל לראות את ההודעות
Start-Sleep -Seconds 3


