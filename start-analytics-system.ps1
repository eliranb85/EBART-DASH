# מערכת Analytics - הפעלה אוטומטית
# הפעל עם: .\start-analytics-system.ps1

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "🚀 מערכת Analytics - הפעלה אוטומטית" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "📋 בודק מצב המערכת...`n" -ForegroundColor Yellow

# בדיקה אם MongoDB רץ
$mongoProcess = Get-Process -Name "mongod" -ErrorAction SilentlyContinue
if ($mongoProcess) {
    Write-Host "✅ MongoDB פועל" -ForegroundColor Green
} else {
    Write-Host "⚠️ MongoDB לא פועל" -ForegroundColor Yellow
    Write-Host "   אם אתה משתמש ב-MongoDB Atlas, זה בסדר" -ForegroundColor Gray
}

Write-Host "`n🔧 בוחר פעולה...`n" -ForegroundColor Yellow
Write-Host "אפשרויות:" -ForegroundColor White
Write-Host "[1] הפעל שרת + הוסף נתוני דמה + פתח דשבורד" -ForegroundColor White
Write-Host "[2] רק הפעל שרת" -ForegroundColor White
Write-Host "[3] הוסף נתוני דמה בלבד" -ForegroundColor White
Write-Host "[4] בדוק ש-API עובד" -ForegroundColor White
Write-Host "[5] פתח הוראות התקנה" -ForegroundColor White
Write-Host "[0] יציאה`n" -ForegroundColor White

$choice = Read-Host "בחר אפשרות (0-5)"

switch ($choice) {
    "1" {
        Write-Host "`n📊 מתחיל מערכת מלאה...`n" -ForegroundColor Cyan
        
        Write-Host "[1/4] 🔄 מוחק נתונים ישנים..." -ForegroundColor Yellow
        Set-Location -Path "$PSScriptRoot\server"
        node seed-analytics.js --clear
        
        Write-Host "`n[2/4] 🌱 מוסיף נתוני דמה חדשים..." -ForegroundColor Yellow
        node seed-analytics.js
        
        Write-Host "`n[3/4] 🧪 בודק ש-API עובד..." -ForegroundColor Yellow
        Start-Sleep -Seconds 2
        node test-analytics-endpoint.js
        
        Write-Host "`n[4/4] 🚀 מפעיל שרת ודשבורד...`n" -ForegroundColor Yellow
        Write-Host "⚠️ שני חלונות חדשים ייפתחו:" -ForegroundColor Yellow
        Write-Host "   1. שרת Node.js (http://localhost:5000)" -ForegroundColor Gray
        Write-Host "   2. דשבורד React (http://localhost:3000)`n" -ForegroundColor Gray
        
        Read-Host "לחץ Enter להמשיך"
        
        # פתיחת שרת
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\server'; node server.js"
        
        # המתנה שהשרת יעלה
        Start-Sleep -Seconds 3
        
        # פתיחת דשבורד
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\ebart-dashboard\ebart-dashboard'; npm start"
        
        Write-Host "`n✅ המערכת הופעלה!" -ForegroundColor Green
        Write-Host "`n📊 לחץ על טאב 'ניתוח' בדשבורד כדי לראות את הנתונים`n" -ForegroundColor Cyan
    }
    
    "2" {
        Write-Host "`n🚀 מפעיל שרת בלבד...`n" -ForegroundColor Cyan
        Set-Location -Path "$PSScriptRoot\server"
        node server.js
    }
    
    "3" {
        Write-Host "`n🌱 מוסיף נתוני דמה...`n" -ForegroundColor Cyan
        $clearChoice = Read-Host "האם למחוק נתונים קיימים? (Y/N)"
        
        Set-Location -Path "$PSScriptRoot\server"
        if ($clearChoice -eq "Y" -or $clearChoice -eq "y") {
            node seed-analytics.js --clear
        } else {
            node seed-analytics.js
        }
        
        Write-Host "`n✅ נתונים נוספו בהצלחה!" -ForegroundColor Green
        Write-Host "   עכשיו הפעל את השרת והדשבורד כדי לראות אותם`n" -ForegroundColor Gray
    }
    
    "4" {
        Write-Host "`n🧪 בודק ש-API עובד...`n" -ForegroundColor Cyan
        Set-Location -Path "$PSScriptRoot\server"
        node test-analytics-endpoint.js
        Write-Host ""
        Read-Host "לחץ Enter להמשיך"
    }
    
    "5" {
        Write-Host "`n📚 פותח מדריכים...`n" -ForegroundColor Cyan
        Start-Process "$PSScriptRoot\START_HERE.md"
        Start-Process "$PSScriptRoot\QUICK_START_REAL_ANALYTICS.md"
        Write-Host "✅ המדריכים נפתחו!`n" -ForegroundColor Green
    }
    
    "0" {
        Write-Host "`n👋 להתראות!`n" -ForegroundColor Cyan
        exit
    }
    
    default {
        Write-Host "`n❌ בחירה לא חוקית`n" -ForegroundColor Red
    }
}

Write-Host "`n"
Read-Host "לחץ Enter לסגירה"
