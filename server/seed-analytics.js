/**
 * סקריפט להוספת נתוני Analytics לדוגמה
 * הפעל עם: node seed-analytics.js
 */

const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const Analytics = require('./models/Analytics');

// התחברות ל-MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('✅ מחובר ל-MongoDB');
  seedAnalytics();
}).catch(err => {
  console.error('❌ שגיאה בהתחברות:', err.message);
  process.exit(1);
});

async function seedAnalytics() {
  try {
    console.log('🌱 מתחיל להזריע נתוני Analytics...');

    // נקה נתונים קיימים (אופציונלי)
    const deleteConfirm = process.argv.includes('--clear');
    if (deleteConfirm) {
      console.log('🗑️ מנקה נתונים קיימים...');
      await Analytics.deleteMany({});
      console.log('✅ נתונים קיימים נמחקו');
    }

    const analyticsData = [];
    
    // יצירת נתוני צפייה לדוגמה ל-20 יצירות
    const artworkIds = Array.from({ length: 20 }, (_, i) => 800 + i); // IDs: 800-819
    const today = new Date();
    
    console.log('📊 יוצר נתוני צפייה...');
    
    // נתוני צפייה מהחודש האחרון
    for (let dayOffset = 30; dayOffset >= 0; dayOffset--) {
      const date = new Date(today);
      date.setDate(date.getDate() - dayOffset);
      
      // כל יצירה מקבלת מספר צפיות אקראי באותו יום
      for (const artworkId of artworkIds) {
        const numViews = Math.floor(Math.random() * 5) + 1; // 1-5 צפיות ליום
        
        for (let i = 0; i < numViews; i++) {
          const viewTime = Math.floor(Math.random() * 300) + 30; // 30-330 שניות
          
          analyticsData.push({
            dataType: 'view-time',
            viewTime: {
              artworkId: artworkId,
              viewTime: viewTime,
              views: 1,
              date: date
            },
            rawData: {
              artworkId: artworkId,
              viewTime: viewTime,
              timestamp: date
            }
          });
        }
      }
    }
    
    console.log('📤 יוצר נתוני שיתופים...');
    
    // נתוני שיתופים לדוגמה
    const platforms = ['facebook', 'twitter', 'linkedin', 'whatsapp'];
    for (let dayOffset = 30; dayOffset >= 0; dayOffset--) {
      const date = new Date(today);
      date.setDate(date.getDate() - dayOffset);
      
      // כל פלטפורמה מקבלת מספר שיתופים אקראי
      for (const platform of platforms) {
        const numShares = Math.floor(Math.random() * 10); // 0-9 שיתופים ליום
        
        for (let i = 0; i < numShares; i++) {
          const artworkId = artworkIds[Math.floor(Math.random() * artworkIds.length)];
          
          analyticsData.push({
            dataType: 'shares',
            shares: {
              platform: platform,
              count: 1,
              date: date
            },
            rawData: {
              artworkId: artworkId,
              platform: platform,
              timestamp: date
            }
          });
        }
      }
    }
    
    console.log(`💾 שומר ${analyticsData.length} רשומות...`);
    
    // שמירה ב-batch (בקבוצות של 1000)
    const batchSize = 1000;
    for (let i = 0; i < analyticsData.length; i += batchSize) {
      const batch = analyticsData.slice(i, i + batchSize);
      await Analytics.insertMany(batch);
      console.log(`✅ נשמרו ${Math.min(i + batchSize, analyticsData.length)}/${analyticsData.length} רשומות`);
    }
    
    console.log('');
    console.log('✨ ההזרעה הושלמה בהצלחה!');
    console.log('');
    console.log('📊 סיכום:');
    console.log(`   • סה"כ רשומות: ${analyticsData.length}`);
    console.log(`   • יצירות: ${artworkIds.length} (IDs: ${artworkIds[0]}-${artworkIds[artworkIds.length - 1]})`);
    console.log(`   • תקופה: ${31} ימים אחרונים`);
    console.log('');
    console.log('🚀 כעת תוכל לראות נתונים בטאב "ניתוח" בדשבורד!');
    console.log('');
    
    process.exit(0);
  } catch (err) {
    console.error('❌ שגיאה בהזרעת נתונים:', err);
    process.exit(1);
  }
}
