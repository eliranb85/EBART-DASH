/**
 * סקריפט בדיקה למערכת התיקיות
 * רץ את הסקריפט הזה כדי לבדוק שהכל עובד
 */

const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const API_URL = 'http://localhost:5000/api/google-storage';

// צבעים לטרמינל
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[36m',
};

function log(emoji, message, color = colors.reset) {
  console.log(`${color}${emoji} ${message}${colors.reset}`);
}

async function testConnection() {
  try {
    log('🔍', 'בודק חיבור ל-Google Cloud Storage...', colors.blue);
    const response = await fetch(`${API_URL}/test`);
    const data = await response.json();
    
    if (response.ok && data.status === 'success') {
      log('✅', 'החיבור תקין!', colors.green);
      log('📊', `Bucket: ${data.bucket}`, colors.reset);
      log('📍', `Location: ${data.location}`, colors.reset);
      return true;
    } else {
      log('❌', 'החיבור נכשל!', colors.red);
      log('💬', data.message || 'שגיאה לא ידועה', colors.red);
      return false;
    }
  } catch (error) {
    log('❌', `שגיאה בחיבור: ${error.message}`, colors.red);
    log('💡', 'ודא שהשרת רץ על http://localhost:5000', colors.yellow);
    return false;
  }
}

async function testGetFiles() {
  try {
    log('📂', 'בודק קבלת רשימת קבצים...', colors.blue);
    const response = await fetch(`${API_URL}/files`);
    const data = await response.json();
    
    if (response.ok) {
      log('✅', `הצלחה! נמצאו ${data.folders?.length || 0} תיקיות ו-${data.files?.length || 0} קבצים`, colors.green);
      return true;
    } else {
      log('❌', 'נכשל לקבל קבצים', colors.red);
      return false;
    }
  } catch (error) {
    log('❌', `שגיאה: ${error.message}`, colors.red);
    return false;
  }
}

async function testCreateFolder() {
  try {
    log('📁', 'בודק יצירת תיקייה...', colors.blue);
    const testFolderName = `test-${Date.now()}`;
    
    const response = await fetch(`${API_URL}/folders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        folderName: testFolderName,
        parentPrefix: ''
      }),
    });
    
    const data = await response.json();
    
    if (response.ok) {
      log('✅', `תיקייה "${testFolderName}" נוצרה בהצלחה!`, colors.green);
      return testFolderName;
    } else {
      log('❌', `נכשל ליצור תיקייה: ${data.error || data.message}`, colors.red);
      return null;
    }
  } catch (error) {
    log('❌', `שגיאה: ${error.message}`, colors.red);
    if (error.message.includes('fetch')) {
      log('💡', 'האם השרת רץ? נסה: node server.js', colors.yellow);
    }
    return null;
  }
}

async function testDeleteFolder(folderName) {
  try {
    log('🗑️', `בודק מחיקת תיקייה "${folderName}"...`, colors.blue);
    
    const response = await fetch(`${API_URL}/folders/${encodeURIComponent(folderName + '/')}`, {
      method: 'DELETE',
    });
    
    const data = await response.json();
    
    if (response.ok) {
      log('✅', `תיקייה נמחקה בהצלחה!`, colors.green);
      return true;
    } else {
      log('⚠️', `לא הצלחתי למחוק (זה בסדר): ${data.error || data.message}`, colors.yellow);
      return false;
    }
  } catch (error) {
    log('⚠️', `שגיאה במחיקה (זה בסדר): ${error.message}`, colors.yellow);
    return false;
  }
}

async function checkRouteExists() {
  try {
    log('🔍', 'בודק אם ה-route של תיקיות קיים...', colors.blue);
    
    // ננסה לשלוח בקשה ל-endpoint שלא קיים - אם נקבל 404 עם "Route not found" זה אומר שה-route לא נטען
    const response = await fetch(`${API_URL}/folders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folderName: 'test-check' })
    });
    
    // אם קיבלנו תשובה (גם אם שגיאה), ה-route קיים
    if (response.status === 404) {
      const text = await response.text();
      if (text.includes('Route not found')) {
        log('❌', 'ה-route לא נטען! השרת רץ עם קוד ישן.', colors.red);
        log('💡', 'פתרון: עצור את השרת (Ctrl+C) והרץ שוב: node server.js', colors.yellow);
        return false;
      }
    }
    
    log('✅', 'ה-route קיים!', colors.green);
    return true;
  } catch (error) {
    log('❌', 'לא יכול להגיע לשרת', colors.red);
    log('💡', 'ודא שהשרת רץ: node server.js', colors.yellow);
    return false;
  }
}

async function runAllTests() {
  console.log('\n' + '='.repeat(50));
  log('🧪', 'בודק מערכת תיקיות Google Cloud Storage', colors.blue);
  console.log('='.repeat(50) + '\n');
  
  // בדיקה 1: האם השרת רץ?
  log('1️⃣', 'בדיקת שרת...', colors.blue);
  const routeExists = await checkRouteExists();
  if (!routeExists) {
    console.log('\n' + '='.repeat(50));
    log('🛑', 'בדיקות נעצרו - השרת צריך הפעלה מחדש', colors.red);
    console.log('='.repeat(50) + '\n');
    process.exit(1);
  }
  console.log('');
  
  // בדיקה 2: חיבור ל-GCS
  log('2️⃣', 'בדיקת חיבור ל-Google Cloud...', colors.blue);
  const connectionOk = await testConnection();
  if (!connectionOk) {
    console.log('\n' + '='.repeat(50));
    log('🛑', 'בדיקות נעצרו - בעיה בחיבור ל-GCS', colors.red);
    log('📖', 'קרא את FIX_GCS_PERMISSIONS.md לפתרון', colors.yellow);
    console.log('='.repeat(50) + '\n');
    process.exit(1);
  }
  console.log('');
  
  // בדיקה 3: קבלת קבצים
  log('3️⃣', 'בדיקת קריאת קבצים...', colors.blue);
  const getFilesOk = await testGetFiles();
  console.log('');
  
  // בדיקה 4: יצירת תיקייה
  log('4️⃣', 'בדיקת יצירת תיקייה...', colors.blue);
  const folderName = await testCreateFolder();
  console.log('');
  
  // בדיקה 5: מחיקת תיקייה (אם נוצרה)
  if (folderName) {
    log('5️⃣', 'בדיקת מחיקת תיקייה...', colors.blue);
    await testDeleteFolder(folderName);
    console.log('');
  }
  
  // סיכום
  console.log('='.repeat(50));
  if (connectionOk && getFilesOk && folderName) {
    log('🎉', 'כל הבדיקות עברו בהצלחה!', colors.green);
    log('✅', 'מערכת התיקיות מוכנה לשימוש!', colors.green);
    console.log('');
    log('📱', 'עכשיו אפשר להשתמש באפליקציה:', colors.blue);
    log('  ', '1. פתח http://localhost:3000', colors.reset);
    log('  ', '2. עבור ל"אחסון בענן"', colors.reset);
    log('  ', '3. לחץ "📁+ תיקייה חדשה"', colors.reset);
    log('  ', '4. תהנה! 🎨', colors.reset);
  } else {
    log('⚠️', 'יש בעיות שצריך לתקן', colors.yellow);
    if (!connectionOk) {
      log('  ', '- תקן את החיבור ל-Google Cloud Storage', colors.yellow);
    }
    if (!folderName) {
      log('  ', '- תקן את יצירת התיקיות', colors.yellow);
    }
  }
  console.log('='.repeat(50) + '\n');
}

// הרצת הבדיקות
runAllTests().catch(error => {
  log('💥', `שגיאה קריטית: ${error.message}`, colors.red);
  console.error(error);
  process.exit(1);
});
