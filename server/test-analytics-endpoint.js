/**
 * סקריפט לבדיקת ה-Analytics endpoints
 * הפעל עם: node test-analytics-endpoint.js
 */

const axios = require('axios');

const API_BASE = 'http://localhost:5000/api/local-analytics';

console.log('🧪 מתחיל בדיקות Analytics...\n');

async function testEndpoints() {
  const tests = [
    {
      name: '1. רישום צפייה',
      method: 'POST',
      url: `${API_BASE}/track/view`,
      data: { artworkId: 999, viewTime: 120 }
    },
    {
      name: '2. רישום שיתוף',
      method: 'POST',
      url: `${API_BASE}/track/share`,
      data: { artworkId: 999, platform: 'facebook' }
    },
    {
      name: '3. קבלת סטטיסטיקות כלליות',
      method: 'GET',
      url: `${API_BASE}/stats`
    },
    {
      name: '4. יצירות הכי נצפות',
      method: 'GET',
      url: `${API_BASE}/top/view-time?limit=5`
    },
    {
      name: '5. נתוני יצירה ספציפית',
      method: 'GET',
      url: `${API_BASE}/artwork/999`
    },
    {
      name: '6. נתוני זמן צפייה',
      method: 'GET',
      url: `${API_BASE}/view-time`
    },
    {
      name: '7. נתוני שיתופים',
      method: 'GET',
      url: `${API_BASE}/shares`
    }
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    try {
      console.log(`\n🔄 מבצע: ${test.name}`);
      console.log(`   URL: ${test.url}`);
      
      let response;
      if (test.method === 'POST') {
        console.log(`   Data: ${JSON.stringify(test.data)}`);
        response = await axios.post(test.url, test.data);
      } else {
        response = await axios.get(test.url);
      }
      
      console.log(`   ✅ הצליח! Status: ${response.status}`);
      console.log(`   Response: ${JSON.stringify(response.data).substring(0, 100)}...`);
      passed++;
      
    } catch (err) {
      console.log(`   ❌ נכשל!`);
      if (err.response) {
        console.log(`   Status: ${err.response.status}`);
        console.log(`   Error: ${JSON.stringify(err.response.data)}`);
      } else if (err.request) {
        console.log(`   ❌ השרת לא עונה - ודא שהשרת רץ על http://localhost:5000`);
      } else {
        console.log(`   Error: ${err.message}`);
      }
      failed++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 סיכום בדיקות:');
  console.log(`   ✅ עבר: ${passed}/${tests.length}`);
  console.log(`   ❌ נכשל: ${failed}/${tests.length}`);
  console.log('='.repeat(60));

  if (failed === 0) {
    console.log('\n🎉 כל הבדיקות עברו בהצלחה!');
    console.log('   המערכת מוכנה לקבל נתונים אמיתיים מהאתר.\n');
  } else {
    console.log('\n⚠️ יש בדיקות שנכשלו.');
    console.log('   ודא שהשרת Node.js רץ על http://localhost:5000\n');
  }
}

// הרצת הבדיקות
testEndpoints().catch(err => {
  console.error('❌ שגיאה כללית:', err.message);
  process.exit(1);
});
