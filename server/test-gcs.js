const { Storage } = require('@google-cloud/storage');
const path = require('path');

// יצירת storage instance עם ה-credentials
const storage = new Storage({
  keyFilename: path.join(__dirname, 'keys/ebart-managment-0ed97542da63.json'),
  projectId: 'ebart-managment'
});

const bucketName = 'ebart-artworks-storage';

async function testConnection() {
  try {
    console.log('🔍 בודק חיבור ל-Google Cloud Storage...\n');
    
    const bucket = storage.bucket(bucketName);
    const [exists] = await bucket.exists();
    
    if (exists) {
      console.log('✅ ה-bucket קיים!');
      
      const [metadata] = await bucket.getMetadata();
      console.log('\n📊 מידע על ה-bucket:');
      console.log('  🪣 שם:', bucketName);
      console.log('  📍 מיקום:', metadata.location);
      console.log('  📦 Storage Class:', metadata.storageClass);
      console.log('  📅 נוצר:', metadata.timeCreated);
      
      // בדיקת קבצים קיימים
      const [files] = await bucket.getFiles();
      console.log('\n📂 קבצים באחסון:', files.length);
      
      if (files.length > 0) {
        console.log('\n📋 דוגמאות קבצים:');
        files.slice(0, 3).forEach(file => {
          console.log(`  - ${file.name}`);
        });
      } else {
        console.log('  (אין קבצים באחסון)');
      }
      
      console.log('\n✅ החיבור תקין! המערכת מוכנה לשימוש.');
      
    } else {
      console.log('❌ ה-bucket לא נמצא!');
      console.log('\n📝 צעדים לפתרון:');
      console.log('1. עבור ל-Google Cloud Console:');
      console.log('   https://console.cloud.google.com/storage/');
      console.log(`2. צור bucket חדש בשם: ${bucketName}`);
      console.log('3. ודא שה-Service Account יש לו הרשאות Storage Object Admin');
    }
    
  } catch (error) {
    console.error('❌ שגיאה בחיבור:', error.message);
    console.log('\n📝 פרטי השגיאה:');
    console.log('  קוד:', error.code);
    console.log('  הודעה:', error.message);
    
    if (error.code === 'ENOENT') {
      console.log('\n⚠️ קובץ ה-credentials לא נמצא!');
      console.log('   ודא שהקובץ קיים בתיקייה: keys/ebart-managment-0ed97542da63.json');
    }
  }
}

testConnection();
