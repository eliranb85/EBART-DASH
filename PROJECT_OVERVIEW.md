# eBart Art Management – סקירת הפרויקט

## תקציר

**eBart Art Management** היא אפליקציית שולחן עבודה (Desktop) לניהול גלריות אומנות. המערכת מאפשרת לנהל יצירות, לקוחות, משימות, אנאליטיקס, אינטגרציה עם WordPress ועוד.

---

## מבנה הפרויקט

### 1. **electron/** – אפליקציית Electron
- **main.js** – נקודת הכניסה של האפליקציה
- מריץ את שרת Express ואת ממשק ה-React בתוך חלון Desktop
- תומך במצב פיתוח ובמצב ייצור (build)

### 2. **ebart-dashboard/ebart-dashboard/** – ממשק React

#### **src/components/** – רכיבי הממשק:
| רכיב | תפקיד |
|------|--------|
| **AIChat** / **AIChatReasoning** | צ'אט עם בינה מלאכותית לעזרה בניהול |
| **AITraining** | אימון ה-AI לפי סגנון ותוכן |
| **Analytics** | ניתוח יצירות (סטטוס מכירה וכו') |
| **AnalyticsDashboard** | דשבורד סטטיסטיקות – צפיות, שיתופים, זמן צפייה |
| **ArtworkAnalyzer** | ניתוח יצירות עם AI (מחיר, תיאור) |
| **ArtworkCard** / **ArtworkRow** | תצוגת כרטיס/שורה ליצירות |
| **AuditLogModal** | יומן ביקורת ושינויים |
| **Calendar** | לוח שנה לאירועים |
| **CategoriesManager** | ניהול קטגוריות יצירות |
| **ClientsManager** | ניהול לקוחות (CRM) |
| **CRMSidebar** | תפריט צד ל-CRM |
| **DarkModeToggle** | מעבר בין מצב בהיר/כהה |
| **ExportButton** | ייצוא נתונים |
| **GalleryLocations** | ניהול מיקומי גלריות |
| **GoogleStorage** | אינטגרציה עם Google Cloud Storage |
| **ImageAnalyzer** | ניתוח תמונות עם AI |
| **ImageGenerator** | יצירת תמונות עם AI |
| **InstagramFeed** / **InstagramProfileCard** | צפייה בפרופיל אינסטגרם |
| **InternalTrackingTable** | מעקב פנימי ליצירות |
| **MegaMenu** | תפריט ראשי |
| **MuseumSearch** | חיפוש במוזיאונים (Met, Cleveland, Artsy וכו') |
| **NewArtworkForm** | טופס הוספת יצירה חדשה |
| **PasswordManager** | ניהול סיסמאות |
| **SaleStatusChart** | גרף סטטוסי מכירה |
| **Settings** | הגדרות מערכת |
| **SocketNotifications** | התראות בזמן אמת |
| **TasksBoard** | לוח משימות (Kanban) |
| **UsefulLinks** | קישורים שימושיים |
| **VersionHistoryModal** | היסטוריית גרסאות יצירות |
| **WebScraper** | גריפת מידע מאתרים |

#### **src/services/** – שירותים:
| שירות | תפקיד |
|-------|--------|
| **api.js** | קריאות API לשרת |
| **aiService.js** | שירות AI |
| **aiMessageHandlers.js** | טיפול בהודעות AI |
| **aiReasoningService.js** | שירות הסקה/נימוק AI |
| **artCollectionService.js** | ניהול אוסף יצירות |
| **artworkTitleService.js** | יצירת כותרות ליצירות |
| **googleStorageService.js** | עבודה עם Google Storage |
| **imageAnalyzerService.js** | ניתוח תמונות |
| **imageGeneratorService.js** | יצירת תמונות |
| **museumSearchService.js** | חיפוש במוזיאונים |
| **placesService.js** | שירות מקומות (Google Places) |
| **scrapingService.js** | גריפה |

#### **src/contexts/** – Contextים:
- **DarkModeContext** – מצב כהה/בהיר
- **NotificationContext** – התראות גלובליות

---

### 3. **server/** – שרת Node.js (Backend)

#### **מודלים (models/):**
| מודל | תפקיד |
|------|--------|
| Analytics | נתוני צפיות, שיתופים, זמן צפייה |
| Artwork | יצירות אומנות |
| ArtworkVersion | גרסאות של יצירות |
| AuditLog | יומן ביקורת |
| Client | לקוחות |
| Event | אירועים |
| Password | סיסמאות שמורות |
| SavedGallerySearch | חיפושים שמורים |
| Task | משימות |

#### **Routes (API):**
| Route | תפקיד |
|-------|--------|
| **analytics** | Analytics כללי |
| **art-collection** | אוסף יצירות |
| **artwork-title-generator** | יצירת כותרות ב-AI |
| **artworks** | CRUD יצירות |
| **audit** | יומן ביקורת |
| **backup** | גיבויים |
| **categories** | קטגוריות |
| **clients** | לקוחות |
| **events** | אירועים |
| **google-storage** | Google Cloud Storage |
| **image-generator** | יצירת תמונות |
| **local-analytics** | Analytics מקומי (צפיות, שיתופים) |
| **media-upload** | העלאת מדיה |
| **museum-search** | חיפוש במוזיאונים |
| **passwords** | סיסמאות |
| **places** | מקומות |
| **scraping** | גריפה |
| **sync-from-wp** | סנכרון מ-WordPress |
| **sync-to-wp** | סנכרון ל-WordPress |
| **tasks** | משימות |
| **analyze-and-price** | ניתוח ומחיר עם AI |

#### **שירותים (services/):**
- **aiPricingService** – תמחור עם AI
- **artworkTitleGenerator** – יצירת כותרות
- **googleVisionService** – ניתוח תמונות
- **imageGenerator.py** – יצירת תמונות (Python)
- **socketService** – התראות בזמן אמת
- **scrapingService** – גריפה
- פרובידרים למוזיאונים: Met, Cleveland, Artsy, Art Institute, LiveAuctioneers, Wikipedia

---

### 4. **wordpress-plugin/** – פלאגין WordPress
- **ebart-analytics-tracker.php** – מעקב צפיות ושיתופים באתר WordPress
- שולח נתונים לשרת Node.js לצורך Analytics

---

### 5. **קבצי הרצה**
- **start-app.bat** / **start-app.ps1** – הפעלת האפליקציה
- **start-analytics-system.bat** / **start-analytics-system.ps1** – הפעלת מערכת Analytics

---

### 6. **מדריכים ותיעוד**
- **START_HERE.md** – נקודת התחלה
- **SUMMARY.md** – סיכום מערכת Analytics
- **ADMIN_PAGE_README.md** – דף ניהול
- **API_KEYS_SETUP.md** – הגדרת מפתחות API
- **GOOGLE_STORAGE_SETUP.md** – הגדרת Google Storage
- ועוד מדריכים נוספים

---

## תפקיד הפרויקט

המערכת מיועדת ל:

1. **ניהול יצירות** – הוספה, עריכה, מחיקה, סנכרון עם WordPress  
2. **ניהול לקוחות** – CRM ללקוחות הגלריה  
3. **משימות ואירועים** – לוח משימות ולוח שנה  
4. **Analytics** – צפיות, שיתופים, זמן צפייה (מהאתר וממסד מקומי)  
5. **AI** – ניתוח תמונות, תמחור, כותרות, צ'אט  
6. **חיפוש במוזיאונים** – השוואת מחירים ומידע  
7. **אינטגרציות** – WordPress, Google Storage, Instagram  
8. **אבטחה** – ניהול סיסמאות, יומן ביקורת  

---

## טכנולוגיות

| שכבת | טכנולוגיה |
|------|-----------|
| Desktop | Electron 28 |
| Frontend | React 19 |
| Backend | Node.js, Express |
| DB | MongoDB |
| AI | שירותים חיצוניים (Google Vision וכו') |

---

## איך להריץ

```powershell
# התקנת כל התלויות
npm run install:all

# בניית React
npm run build:react

# הרצת אפליקציית Electron
npm run electron
```

או להשתמש ב-`start-app.ps1` להפעלה מהירה.
