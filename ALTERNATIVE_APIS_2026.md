# APIs חלופיים למחירי יצירות - 2026

## ⚠️ מצב נוכחי (2026)

**Artsy Public API** - הופסק ביולי 2025 (לא זמין יותר - הוסר מהקוד)  
**Art Collection API** - דורש API key, לפעמים מחזיר 503

## 🔍 אפשרויות זמינות

### 1. **Art Collection API** (מומלץ - אם יש API key)
- **סטטוס**: דורש API key, לפעמים מחזיר 503
- **עלות**: תלוי בתוכנית
- **איך להשיג**: https://partner.artcollection.io
- **יתרונות**: API רשמי, נתונים מפורטים
- **חסרונות**: לפעמים לא זמין

### 2. **LiveAuctioneers** (לא זמין כ-API חינמי)
- **סטטוס**: אין API רשמי חינמי
- **אפשרויות**:
  - **Apify Scraper**: $10 לכל 1,000 תוצאות
  - **Web Scraping**: אפשרי אבל עלול להפר ToS
- **מסד נתונים**: 29 מיליון תוצאות מ-1999
- **URL**: https://www.liveauctioneers.com/auction-results

### 3. **AuctionsData** (בתשלום)
- **עלות**: $569-3,200 לשנה
- **נתונים**: 100,000+ מכירות, 67,500+ אמנים
- **URL**: https://auctionsdata.com
- **צור קשר**: דרך טופס שותפים

### 4. **Artnet Price Database** (בתשלום)
- **עלות**: $32.50-1,175 לשנה
- **נתונים**: 17 מיליון תוצאות מ-1983
- **URL**: https://www.artnet.com/price-database

## 💡 המלצות

### פתרון מיידי (2026):
1. **השתמש ב-Art Collection API** אם יש לך API key
   - המערכת תנסה אותו קודם
   - אם נכשל, תעבור ל-fallbacks

2. **הוסף API key של Art Collection**
   - זה הפתרון הכי יציב
   - הוסף ל-`.env`: `artCollectionApi=YOUR_KEY`

3. **אם אין API key**:
   - המערכת תציג הודעת שגיאה ברורה
   - תציע להוסיף API key
   - תציג אזהרות על APIs לא זמינים

### פתרונות עתידיים:
1. **Apify LiveAuctioneers Scraper**
   - עלות: $10 לכל 1,000 תוצאות
   - יציב ואמין
   - דורש חשבון Apify

2. **AuctionsData Partnership**
   - אם יש לך תקציב
   - נתונים מקיפים ביותר
   - API רשמי

3. **Web Scraping מותאם אישית**
   - דורש פיתוח
   - עלול להפר ToS
   - לא מומלץ לייצור

## 🔧 מה המערכת עושה עכשיו

המערכת מנסה בסדר הזה:

1. **Art Collection API** (אם יש API key ו-artistId)
   - זה הפתרון העיקרי והמומלץ
2. **LiveAuctioneers** (fallback - placeholder, לא מיושם עדיין)
   - דורש web scraping או Apify service

אם כולם נכשלים, המערכת:
- מחזירה הודעת שגיאה ברורה
- מציגה אזהרות
- מציעה להוסיף API key של Art Collection

## 📝 הוראות להוספת API Key

הוסף ל-`.env` בשרת:
```env
artCollectionApi=YOUR_ART_COLLECTION_API_KEY
```

זה יפתור את רוב הבעיות.

## 🆘 אם אין API key

אם אין לך API key של Art Collection:

1. **הירשם ל-Art Collection Partner**: https://partner.artcollection.io
2. **או** השתמש ב-Apify LiveAuctioneers Scraper (בתשלום)
3. **או** צור קשר עם AuctionsData לשותפות

בינתיים, המערכת תציג הודעות ברורות על מה חסר.
