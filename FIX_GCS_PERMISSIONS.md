# 🔧 תיקון הרשאות Google Cloud Storage

## ⚠️ הבעיה

ה-Service Account שלך (`ebart-storage-sa@ebart-managment.iam.gserviceaccount.com`) לא יכול לגשת ל-bucket `ebart-artworks-storage`.

זה יכול להיות מאחת משתי סיבות:
1. ה-bucket לא קיים
2. ה-Service Account לא קיבל הרשאות

---

## ✅ פתרון - שלב אחר שלב

### שלב 1: כניסה ל-Google Cloud Console

1. עבור ל-Google Cloud Console:
   ```
   https://console.cloud.google.com/
   ```

2. ודא שאתה ב-Project הנכון: **ebart-managment**
   (תראה את שם ה-Project בפינה השמאלית העליונה)

---

### שלב 2: יצירת ה-Bucket (אם לא קיים)

1. עבור ל-Cloud Storage:
   ```
   https://console.cloud.google.com/storage/browser
   ```

2. לחץ על **"CREATE BUCKET"** (או **"צור bucket"** בעברית)

3. מלא את הפרטים:
   - **שם**: `ebart-artworks-storage`
   - **Location type**: `Region` או `Multi-region` (מומלץ: `us-central1`)
   - **Storage class**: `Standard`
   - **Access control**: `Uniform`
   - **Protection tools**: השאר ברירות מחדל

4. לחץ **"CREATE"**

---

### שלב 3: מתן הרשאות ל-Service Account

#### אופציה א': דרך ה-Bucket (מומלץ)

1. בעמוד Cloud Storage, לחץ על שם ה-bucket `ebart-artworks-storage`

2. עבור לטאב **"PERMISSIONS"** (או **"הרשאות"**)

3. לחץ על **"GRANT ACCESS"** (או **"מתן גישה"**)

4. הוסף את ה-Principal:
   ```
   ebart-storage-sa@ebart-managment.iam.gserviceaccount.com
   ```

5. בחר את התפקיד (Role):
   ```
   Storage Object Admin
   ```
   
   או חפש: `roles/storage.objectAdmin`

6. לחץ **"SAVE"**

#### אופציה ב': דרך IAM (אלטרנטיבה)

1. עבור ל-IAM:
   ```
   https://console.cloud.google.com/iam-admin/iam
   ```

2. מצא את ה-Service Account:
   ```
   ebart-storage-sa@ebart-managment.iam.gserviceaccount.com
   ```

3. לחץ על **"עריכה"** (עיפרון) ליד ה-Service Account

4. לחץ על **"ADD ANOTHER ROLE"**

5. בחר:
   ```
   Storage Admin
   ```
   או
   ```
   Storage Object Admin
   ```

6. לחץ **"SAVE"**

---

### שלב 4: בדיקה שהתיקון עבד

1. פתח Terminal/PowerShell בתיקיית `server`

2. הרץ את סקריפט הבדיקה:
   ```bash
   node test-gcs.js
   ```

3. תוצאה מצופה:
   ```
   ✅ ה-bucket קיים!
   📊 מידע על ה-bucket:
     🪣 שם: ebart-artworks-storage
     📍 מיקום: US
     📦 Storage Class: STANDARD
     ...
   ✅ החיבור תקין! המערכת מוכנה לשימוש.
   ```

---

## 🎯 הרשאות מומלצות

ל-Service Account צריכות להיות אחת מההרשאות הבאות:

### 1. Storage Object Admin (מומלץ)
- **Role**: `roles/storage.objectAdmin`
- **מה זה מאפשר**: קריאה, כתיבה, מחיקה של קבצים
- **מה זה לא מאפשר**: מחיקה של bucket עצמו

### 2. Storage Admin (אופציה חזקה יותר)
- **Role**: `roles/storage.admin`
- **מה זה מאפשר**: כל הפעולות כולל מחיקת bucket

---

## 🔍 בדיקת הרשאות (אם עדיין לא עובד)

### 1. בדוק את ההרשאות של ה-Bucket:

```bash
gsutil iam get gs://ebart-artworks-storage
```

### 2. תן הרשאות ישירות דרך gsutil:

```bash
gsutil iam ch serviceAccount:ebart-storage-sa@ebart-managment.iam.gserviceaccount.com:objectAdmin gs://ebart-artworks-storage
```

### 3. בדוק שה-Service Account פעיל:

1. עבור ל-Service Accounts:
   ```
   https://console.cloud.google.com/iam-admin/serviceaccounts
   ```

2. ודא שה-Service Account לא מושבת (Disabled)

---

## ⚙️ קונפיגורציה נוספת (אופציונלי)

### הגדרת CORS (אם תרצה גישה ישירה מהדפדפן)

1. צור קובץ `cors.json`:
   ```json
   [
     {
       "origin": ["http://localhost:3000", "http://localhost:3001"],
       "method": ["GET", "POST", "DELETE"],
       "responseHeader": ["Content-Type"],
       "maxAgeSeconds": 3600
     }
   ]
   ```

2. הפעל:
   ```bash
   gsutil cors set cors.json gs://ebart-artworks-storage
   ```

### הגדרת Lifecycle (מחיקה אוטומטית של קבצים ישנים)

1. צור קובץ `lifecycle.json`:
   ```json
   {
     "lifecycle": {
       "rule": [
         {
           "action": {"type": "Delete"},
           "condition": {"age": 365}
         }
       ]
     }
   }
   ```

2. הפעל:
   ```bash
   gsutil lifecycle set lifecycle.json gs://ebart-artworks-storage
   ```

---

## 🆘 עדיין לא עובד?

### בדוק את הדברים הבאים:

1. **Project ID נכון?**
   - ב-`google-storage.js` צריך להיות: `projectId: 'ebart-managment'`

2. **Service Account נכון?**
   - ב-`ebart-managment-0ed97542da63.json` צריך להיות:
   ```json
   "client_email": "ebart-storage-sa@ebart-managment.iam.gserviceaccount.com"
   ```

3. **Billing פעיל?**
   - ב-Project צריך להיות billing account מחובר
   - עבור ל: https://console.cloud.google.com/billing

4. **API מופעל?**
   - עבור ל: https://console.cloud.google.com/apis/library/storage.googleapis.com
   - לחץ על **"ENABLE"** אם לא מופעל

---

## 📞 פקודות שימושיות

### בדיקת חיבור:
```bash
node test-gcs.js
```

### רשימת כל ה-buckets:
```bash
gsutil ls
```

### רשימת קבצים ב-bucket:
```bash
gsutil ls gs://ebart-artworks-storage
```

### העלאת קובץ בדיקה ידנית:
```bash
echo "test" > test.txt
gsutil cp test.txt gs://ebart-artworks-storage/test.txt
```

---

## ✨ אחרי התיקון

אחרי שתתקן את ההרשאות:

1. הרץ את השרת:
   ```bash
   cd server
   node server.js
   ```

2. הרץ את הלקוח:
   ```bash
   cd ebart-dashboard/ebart-dashboard
   npm start
   ```

3. פתח את האפליקציה והיכנס לטאב **"אחסון בענן ☁️"**

4. נסה להעלות תמונה - אמור לעבוד! 🎉

---

**בהצלחה! 🚀**

אם יש בעיות נוספות, בדוק את הלוגים של השרת או פנה לתמיכה של Google Cloud.
