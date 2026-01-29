const express = require('express');
const router = express.Router();
const { Storage } = require('@google-cloud/storage');
const multer = require('multer');
const path = require('path');

// יצירת storage instance עם ה-credentials
const storage = new Storage({
  keyFilename: path.join(__dirname, '../keys/ebart-managment-0ed97542da63.json'),
  projectId: 'ebart-managment'
});

const bucketName = 'ebart-artworks-storage';
const bucket = storage.bucket(bucketName);

// הגדרת multer לטיפול בהעלאות
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('סוג הקובץ לא נתמך. אנא העלה תמונות בלבד (JPEG, PNG, GIF, WEBP)'));
    }
  }
});

// ✅ קבלת רשימת כל הקבצים (עם תמיכה בתיקיות)
router.get('/files', async (req, res) => {
  try {
    const { prefix = '' } = req.query; // תיקייה נוכחית
    console.log('🔍 מחפש קבצים ב-bucket:', bucketName, 'prefix:', prefix);
    
    const [files] = await bucket.getFiles({ prefix: prefix });
    
    // הפרדה בין תיקיות לקבצים
    const folders = new Set();
    const fileList = [];
    
    for (const file of files) {
      const relativePath = file.name.substring(prefix.length);
      const parts = relativePath.split('/');
      
      if (parts.length > 1 && parts[0]) {
        // זו תיקייה
        folders.add(parts[0]);
      } else if (parts[0] && !file.name.endsWith('.folder')) {
        // זה קובץ רגיל (לא placeholder של תיקייה)
        const [metadata] = await file.getMetadata();
        const [url] = await file.getSignedUrl({
          action: 'read',
          expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        });
        
        fileList.push({
          name: file.name,
          displayName: parts[0],
          size: metadata.size,
          contentType: metadata.contentType,
          created: metadata.timeCreated,
          updated: metadata.updated,
          url: url,
          publicUrl: `https://storage.googleapis.com/${bucketName}/${file.name}`,
          isFolder: false
        });
      }
    }
    
    // המרת התיקיות למערך
    const folderList = Array.from(folders).map(folderName => ({
      name: prefix + folderName + '/',
      displayName: folderName,
      isFolder: true
    }));
    
    console.log(`✅ נמצאו ${folderList.length} תיקיות ו-${fileList.length} קבצים`);
    res.json({ 
      folders: folderList,
      files: fileList, 
      count: folderList.length + fileList.length,
      currentPrefix: prefix
    });
    
  } catch (error) {
    console.error('❌ שגיאה בטעינת קבצים:', error);
    res.status(500).json({ 
      error: 'שגיאה בטעינת קבצים',
      message: error.message 
    });
  }
});

// ✅ יצירת תיקייה חדשה
router.post('/folders', async (req, res) => {
  try {
    const { folderName, parentPrefix = '' } = req.body;
    
    if (!folderName) {
      return res.status(400).json({ error: 'שם התיקייה חובה' });
    }
    
    // ניקוי שם התיקייה
    const cleanFolderName = folderName.trim().replace(/[\/\\]/g, '-');
    const fullPath = parentPrefix + cleanFolderName + '/.folder';
    
    console.log('📁 יוצר תיקייה:', fullPath);
    
    // יצירת קובץ placeholder לתיקייה
    const file = bucket.file(fullPath);
    await file.save('', {
      metadata: {
        contentType: 'application/x-folder',
        metadata: {
          type: 'folder',
          created: new Date().toISOString()
        }
      }
    });
    
    console.log('✅ התיקייה נוצרה בהצלחה:', cleanFolderName);
    
    res.json({
      message: 'התיקייה נוצרה בהצלחה',
      folder: {
        name: parentPrefix + cleanFolderName + '/',
        displayName: cleanFolderName,
        isFolder: true
      }
    });
    
  } catch (error) {
    console.error('❌ שגיאה ביצירת תיקייה:', error);
    res.status(500).json({ 
      error: 'שגיאה ביצירת התיקייה',
      message: error.message 
    });
  }
});

// ✅ העלאת קובץ חדש (עם תמיכה בתיקיות)
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'לא נבחר קובץ להעלאה' });
    }

    const { originalname, buffer, mimetype } = req.file;
    const { description, category, folder = '' } = req.body;
    
    // יצירת שם ייחודי לקובץ
    const timestamp = Date.now();
    const filename = folder + `${timestamp}-${originalname}`;
    
    console.log('📤 מעלה קובץ:', filename);
    
    const blob = bucket.file(filename);
    const blobStream = blob.createWriteStream({
      metadata: {
        contentType: mimetype,
        metadata: {
          description: description || '',
          category: category || 'uncategorized',
          uploadDate: new Date().toISOString(),
          originalName: originalname
        }
      }
    });

    return new Promise((resolve, reject) => {
      blobStream.on('error', (error) => {
        console.error('❌ שגיאה בהעלאה:', error);
        reject(error);
      });

      blobStream.on('finish', async () => {
        try {
          // יצירת URL ציבורי זמני
          const [url] = await blob.getSignedUrl({
            action: 'read',
            expires: Date.now() + 7 * 24 * 60 * 60 * 1000, // שבוע
          });
          
          const [metadata] = await blob.getMetadata();
          
          console.log('✅ הקובץ הועלה בהצלחה:', filename);
          
          resolve(res.json({
            message: 'הקובץ הועלה בהצלחה',
            file: {
              name: filename,
              originalName: originalname,
              size: metadata.size,
              contentType: metadata.contentType,
              url: url,
              publicUrl: `https://storage.googleapis.com/${bucketName}/${filename}`,
              created: metadata.timeCreated
            }
          }));
        } catch (error) {
          console.error('❌ שגיאה בקבלת metadata:', error);
          reject(error);
        }
      });

      blobStream.end(buffer);
    });
    
  } catch (error) {
    console.error('❌ שגיאה בהעלאת קובץ:', error);
    res.status(500).json({ 
      error: 'שגיאה בהעלאת הקובץ',
      message: error.message 
    });
  }
});

// ✅ מחיקת קובץ
router.delete('/files/:filename', async (req, res) => {
  try {
    // המרת את כל ה-path (כולל slashes) לשם הקובץ
    const filename = decodeURIComponent(req.url.split('/files/')[1]);
    
    console.log('🗑️ מוחק קובץ:', filename);
    
    const file = bucket.file(filename);
    await file.delete();
    
    console.log('✅ הקובץ נמחק בהצלחה:', filename);
    
    res.json({ 
      message: 'הקובץ נמחק בהצלחה',
      filename: filename
    });
    
  } catch (error) {
    console.error('❌ שגיאה במחיקת קובץ:', error);
    
    if (error.code === 404) {
      return res.status(404).json({ 
        error: 'הקובץ לא נמצא',
        message: 'הקובץ שביקשת למחוק לא קיים ב-bucket'
      });
    }
    
    res.status(500).json({ 
      error: 'שגיאה במחיקת הקובץ',
      message: error.message 
    });
  }
});

// ✅ מחיקת תיקייה (עם כל התוכן)
router.delete('/folders/:folderPath', async (req, res) => {
  try {
    // המרת את כל ה-path (כולל slashes) לנתיב התיקייה
    const folderPath = decodeURIComponent(req.url.split('/folders/')[1]);
    const prefix = folderPath.endsWith('/') ? folderPath : folderPath + '/';
    
    console.log('🗑️ מוחק תיקייה:', prefix);
    
    // קבלת כל הקבצים בתיקייה
    const [files] = await bucket.getFiles({ prefix: prefix });
    
    if (files.length === 0) {
      return res.status(404).json({ 
        error: 'התיקייה לא נמצאה או ריקה'
      });
    }
    
    // מחיקת כל הקבצים
    await Promise.all(files.map(file => file.delete()));
    
    console.log(`✅ התיקייה נמחקה בהצלחה: ${prefix} (${files.length} קבצים)`);
    
    res.json({ 
      message: 'התיקייה נמחקה בהצלחה',
      folder: prefix,
      deletedFiles: files.length
    });
    
  } catch (error) {
    console.error('❌ שגיאה במחיקת תיקייה:', error);
    res.status(500).json({ 
      error: 'שגיאה במחיקת התיקייה',
      message: error.message 
    });
  }
});

// ✅ קבלת קישור ציבורי זמני לקובץ
router.get('/files/:filename/url', async (req, res) => {
  try {
    const { filename } = req.params;
    const { expiresIn = 7 } = req.query; // ברירת מחדל - 7 ימים
    
    const file = bucket.file(filename);
    const [exists] = await file.exists();
    
    if (!exists) {
      return res.status(404).json({ error: 'הקובץ לא נמצא' });
    }
    
    const [url] = await file.getSignedUrl({
      action: 'read',
      expires: Date.now() + parseInt(expiresIn) * 24 * 60 * 60 * 1000,
    });
    
    console.log('🔗 נוצר קישור זמני לקובץ:', filename);
    
    res.json({ 
      url: url,
      expiresIn: `${expiresIn} days`,
      filename: filename
    });
    
  } catch (error) {
    console.error('❌ שגיאה ביצירת קישור:', error);
    res.status(500).json({ 
      error: 'שגיאה ביצירת קישור',
      message: error.message 
    });
  }
});

// ✅ בדיקת חיבור
router.get('/test', async (req, res) => {
  try {
    const [exists] = await bucket.exists();
    
    if (exists) {
      const [metadata] = await bucket.getMetadata();
      res.json({
        status: 'success',
        message: '✅ החיבור ל-Google Cloud Storage פעיל',
        bucket: bucketName,
        location: metadata.location,
        storageClass: metadata.storageClass
      });
    } else {
      res.status(404).json({
        status: 'error',
        message: `❌ ה-bucket '${bucketName}' לא נמצא`
      });
    }
  } catch (error) {
    console.error('❌ שגיאה בבדיקת חיבור:', error);
    res.status(500).json({
      status: 'error',
      message: 'שגיאה בחיבור ל-Google Cloud Storage',
      error: error.message
    });
  }
});

module.exports = router;
