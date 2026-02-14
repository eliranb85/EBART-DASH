# מפעיל Cloudflare Tunnel ל־localhost:5000
# הדומיין יופיע בחלון שייפתח – העתק אותו והזן בווורדפרס (הגדרות → EB Art תוכן דף)

$projectRoot = $PSScriptRoot
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Cloudflare Tunnel – תוכן דף + API" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan
Write-Host "בודק ש-cloudflared מותקן..." -ForegroundColor Yellow
$cloudflared = Get-Command cloudflared -ErrorAction SilentlyContinue
if (-not $cloudflared) {
    Write-Host "לא נמצא cloudflared. התקן מ: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation`n" -ForegroundColor Red
    Read-Host "לחץ Enter לסגירה"
    exit 1
}
Write-Host "פותח חלון עם הטונל...`n" -ForegroundColor Green
Write-Host "בחלון שייפתח:" -ForegroundColor White
Write-Host "  1. חכה עד שיופיע שורה עם https://....trycloudflare.com" -ForegroundColor Gray
Write-Host "  2. העתק את הכתובת המלאה (כולל https://)" -ForegroundColor Gray
Write-Host "  3. בווורדפרס: הגדרות → EB Art תוכן דף → הדבק בשדה 'כתובת שרת ה-API'`n" -ForegroundColor Gray
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Write-Host 'Tunnel ל־http://localhost:5000' -ForegroundColor Cyan; Write-Host ''; cloudflared tunnel --url http://localhost:5000"
Write-Host "חלון הטונל נפתח. העתק משם את ה-URL.`n" -ForegroundColor Green
Read-Host "לחץ Enter לסגירת סקריפט זה (הטונל ימשיך לרוץ בחלון השני)"
