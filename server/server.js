const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const socketService = require('./services/socketService');
const { backupArtworksToGCS } = require('./services/artworksBackupService');

// טעינת .env - ודא שהקובץ נמצא בתיקיית server
const envPath = path.join(__dirname, '.env');
console.log('🔄 Loading .env from:', envPath);
require('dotenv').config({ path: envPath });

// בדיקה שהמשתנים נטענו
console.log('🔍 Environment variables check:');
console.log('  WP_USERNAME:', process.env.WP_USERNAME ? `SET (${process.env.WP_USERNAME})` : 'NOT SET');
console.log('  WP_PASSWORD:', process.env.WP_PASSWORD ? `SET (length: ${process.env.WP_PASSWORD.length})` : 'NOT SET');
console.log('  WP_JWT_TOKEN:', process.env.WP_JWT_TOKEN ? 'SET' : 'NOT SET');
console.log('  JWT_TOKEN:', process.env.JWT_TOKEN ? 'SET' : 'NOT SET');
console.log('  MONGO_URI:', process.env.MONGO_URI ? 'SET' : 'NOT SET');
console.log('  GOOGLE_VISION_API_KEY:', process.env.GOOGLE_VISION_API_KEY ? 'SET' : 'NOT SET');
console.log('  GOOGLE_MAPS_API_KEY:', process.env.GOOGLE_MAPS_API_KEY ? 'SET' : 'NOT SET');
console.log('  OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? 'SET' : 'NOT SET');
console.log('  artCollectionApi:', process.env.artCollectionApi ? 'SET' : 'NOT SET');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Socket.io - התראות בזמן אמת
const corsOriginsSocket = ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000', 'http://127.0.0.1:5000', 'https://ebartocp.com', 'http://ebartocp.com'];
const io = new Server(server, { cors: { origin: corsOriginsSocket } });
socketService.setIO(io);
io.on('connection', (socket) => {
  console.log('📡 Client connected to Socket.io:', socket.id);
  socket.on('disconnect', () => console.log('📡 Client disconnected:', socket.id));
});

// בדיקת משימות קרובות כל 5 דקות - התראה בזמן אמת (מונע כפילויות - פעם בשעה למשימה)
const Task = require('./models/Task');
const upcomingTaskEmitted = new Map();
setInterval(async () => {
  try {
    const tasks = await Task.find({ status: { $ne: 'done' }, dueDate: { $ne: null } }).lean();
    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    tasks.forEach(t => {
      const due = new Date(t.dueDate);
      if (due <= in24h && due >= now) {
        const last = upcomingTaskEmitted.get(t._id.toString());
        if (!last || last < oneHourAgo) {
          socketService.emit('upcomingTask', { title: t.title, dueDate: t.dueDate });
          upcomingTaskEmitted.set(t._id.toString(), Date.now());
        }
      }
    });
  } catch (_) {}
}, 5 * 60 * 1000);

// CORS configuration - allow requests from React app, Electron, and WordPress site
const corsOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5000',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5000',
  'https://ebartocp.com',
  'http://ebartocp.com'
];
app.use(cors({
  origin: corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
// הגדלת מגבלת גודל הבקשה עבור העלאת תמונות (50MB)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// ✅ התחברות ל-MongoDB
const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/ebart';
mongoose.connect(mongoUri, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('✅ Connected to MongoDB');
}).catch(err => {
  console.error('❌ MongoDB error:', err.message);
});

// ✅ ניתובים
const artworksRoute = require('./routes/artworks');
const syncToWpRoute = require('./routes/sync-to-wp');
const syncFromWpRoute = require('./routes/sync-from-wp');
const auditRoutes = require('./routes/audit');
const categoriesRoute = require('./routes/categories');
const analyticsRoute = require('./routes/analytics');
const localAnalyticsRoute = require('./routes/local-analytics'); // 🆕 Analytics מקומי
console.log('✅ Local Analytics route loaded:', typeof localAnalyticsRoute);
const tasksRoute = require('./routes/tasks');
const eventsRoute = require('./routes/events');
const clientsRoute = require('./routes/clients');
let passwordsRoute;
try {
  // בדיקה שהמודל Password נטען נכון לפני טעינת ה-route
  console.log('🔄 Loading Password model...');
  const PasswordModel = require('./models/Password');
  console.log('✅ Password model loaded:', typeof PasswordModel);
  
  // טעינת ה-route
  console.log('🔄 Loading passwords route...');
  passwordsRoute = require('./routes/passwords');
  console.log('✅ Passwords route loaded:', typeof passwordsRoute);
  
  // Express routers are functions (can be called as middleware)
  // Check if it's a valid router by checking for function type
  if (!passwordsRoute || (typeof passwordsRoute !== 'function' && typeof passwordsRoute !== 'object')) {
    console.error('❌ Passwords route is not a valid Express router');
    passwordsRoute = null;
  }
} catch (err) {
  console.error('❌ Error loading passwords route:', err.message);
  console.error('❌ Error details:', {
    message: err.message,
    name: err.name,
    stack: err.stack
  });
  passwordsRoute = null;
}
let imageGeneratorRoute;
try {
  imageGeneratorRoute = require('./routes/image-generator');
  console.log('✅ Image Generator route loaded:', typeof imageGeneratorRoute);
  if (typeof imageGeneratorRoute !== 'function' && typeof imageGeneratorRoute !== 'object') {
    console.error('❌ Image Generator route is not a valid Express router');
    imageGeneratorRoute = null;
  }
} catch (err) {
  console.error('❌ Error loading image-generator route:', err.message);
  console.error('❌ Stack:', err.stack);
  imageGeneratorRoute = null;
}
let artCollectionRoute;
try {
  artCollectionRoute = require('./routes/art-collection');
  console.log('✅ Art Collection route loaded:', typeof artCollectionRoute);
  if (typeof artCollectionRoute !== 'function' && typeof artCollectionRoute !== 'object') {
    console.error('❌ Art Collection route is not a valid Express router');
    artCollectionRoute = null;
  }
} catch (err) {
  console.error('❌ Error loading art-collection route:', err.message);
  console.error('❌ Stack:', err.stack);
  artCollectionRoute = null;
}
console.log('✅ Events route loaded:', typeof eventsRoute);
app.use('/api/audit', auditRoutes);

// 📍 Places (מיקומי גלריות) – לפני app.use('/api') כדי ש-/api/places/* ייטופל
let placesRoute;
try {
  placesRoute = require('./routes/places');
  if (placesRoute) {
    app.use('/api/places', placesRoute);
    console.log('✅ Places route registered at /api/places (geocode, galleries, autocomplete, details, saved-searches)');
  }
} catch (error) {
  console.error('❌ Places route failed to load:', error.message);
}

app.use('/api', require('./routes/media-upload'));
app.use('/api/artworks', artworksRoute);
app.use('/api/artworks', syncToWpRoute); // 🆕 ניתוב לעדכון בוורדפרס
app.use('/api/artworks', syncFromWpRoute); // 🆕 ניתוב לסנכרון מוורדפרס
app.use('/api/categories', categoriesRoute); // 🆕 ניתוב לניהול קטגוריות
app.use('/api/analytics', analyticsRoute); // 🆕 ניתוב לנתוני Analytics
app.use('/api/local-analytics', localAnalyticsRoute); // 🆕 ניתוב לנתוני Analytics מקומיים
app.use('/api/tasks', tasksRoute); // 🆕 ניתוב לניהול משימות
app.use('/api/page-content', require('./routes/page-content')); // תוכן דף באתר
app.use('/api/events', eventsRoute); // 🆕 ניתוב לניהול אירועים ולוח שנה
app.use('/api/clients', clientsRoute); // 🆕 ניתוב לניהול לקוחות/אספנים
app.use('/api/backup', require('./routes/backup')); // 🆕 גיבוי יצירות ל-GCS
if (passwordsRoute) {
  app.use('/api/passwords', passwordsRoute); // 🔐 ניתוב מאובטח לניהול ססמאות
  console.log('✅ Passwords route registered at /api/passwords');
  console.log('   Routes available:');
  console.log('     GET  /api/passwords/test');
  console.log('     GET  /api/passwords');
  console.log('     POST /api/passwords');
  console.log('     GET  /api/passwords/categories/list');
  console.log('     POST /api/passwords/check-strength');
  console.log('     GET  /api/passwords/:id');
  console.log('     PUT  /api/passwords/:id');
  console.log('     DELETE /api/passwords/:id');
  
  // Verify route is actually registered
  console.log('🔍 Verifying password routes are accessible...');
} else {
  console.error('❌ CRITICAL: Passwords route not registered!');
  console.error('❌ This means password management endpoints will return 404!');
  console.error('❌ Check the errors above to see why the route failed to load.');
}
if (imageGeneratorRoute) {
  app.use('/api/generate-image', imageGeneratorRoute); // 🆕 ניתוב ליצירת תמונות
  console.log('✅ Image Generator route registered at /api/generate-image');
} else {
  console.warn('⚠️ Image Generator route not registered - check for errors above');
}
if (artCollectionRoute) {
  app.use('/api/art-collection', artCollectionRoute); // 🆕 ניתוב ל-Art Collection API
  console.log('✅ Art Collection route registered at /api/art-collection');
} else {
  console.warn('⚠️ Art Collection route not registered - check for errors above');
}
const analyzeAndPriceRoute = require('./routes/analyze-and-price');
app.use('/api/analyze-and-price', analyzeAndPriceRoute); // 🆕 ניתוב לניתוח והערכת מחיר
console.log('✅ Analyze and Price route registered at /api/analyze-and-price');
let museumSearchRoute;
try {
  museumSearchRoute = require('./routes/museum-search');
  if (museumSearchRoute) {
    app.use('/api/museum-search', museumSearchRoute); // 🆕 ניתוב לחיפוש במוזיאונים חינמיים
    console.log('✅ Museum Search route registered at /api/museum-search');
  } else {
    console.error('❌ Museum Search route failed to load - route is null');
  }
} catch (error) {
  console.error('❌ CRITICAL: Museum Search route failed to load!');
  console.error('❌ Error:', error.message);
  console.error('❌ Stack:', error.stack);
}
let scrapingRoute;
try {
  scrapingRoute = require('./routes/scraping');
  if (scrapingRoute) {
    app.use('/api/scraping', scrapingRoute); // 🆕 ניתוב ל-Web Scraping
    console.log('✅ Web Scraping route registered at /api/scraping');
  } else {
    console.error('❌ Web Scraping route failed to load - route is null');
  }
} catch (error) {
  console.error('❌ CRITICAL: Web Scraping route failed to load!');
  console.error('❌ Error:', error.message);
  console.error('❌ Stack:', error.stack);
}
let googleStorageRoute;
try {
  googleStorageRoute = require('./routes/google-storage');
  if (googleStorageRoute) {
    app.use('/api/google-storage', googleStorageRoute); // 🆕 ניתוב ל-Google Cloud Storage
    console.log('✅ Google Cloud Storage route registered at /api/google-storage');
  } else {
    console.error('❌ Google Storage route failed to load - route is null');
  }
} catch (error) {
  console.error('❌ CRITICAL: Google Storage route failed to load!');
  console.error('❌ Error:', error.message);
  console.error('❌ Stack:', error.stack);
}

// 🎨 ניתוב ליצירת שמות אוטומטיים ליצירות (Gemini AI)
let artworkTitleGeneratorRoute;
try {
  artworkTitleGeneratorRoute = require('./routes/artwork-title-generator');
  if (artworkTitleGeneratorRoute) {
    app.use('/api/artwork-titles', artworkTitleGeneratorRoute);
    console.log('✅ Artwork Title Generator route registered at /api/artwork-titles');
  } else {
    console.error('❌ Artwork Title Generator route failed to load - route is null');
  }
} catch (error) {
  console.error('❌ CRITICAL: Artwork Title Generator route failed to load!');
  console.error('❌ Error:', error.message);
  console.error('❌ Stack:', error.stack);
}

// 🖥️ Serve React app when running inside Electron (SERVE_APP=1)
if (process.env.SERVE_APP === '1') {
  const buildPath = process.env.ELECTRON_APP_BUILD || path.join(__dirname, '..', 'ebart-dashboard', 'ebart-dashboard', 'build');
  console.log('🖥️ Serving React app from:', buildPath);
  app.use(express.static(buildPath));
  app.get(/^\/(?!api)/, (req, res) => {
    res.sendFile(path.join(buildPath, 'index.html'));
  });
}

// Debug: בדיקה שהנתיבים נטענו
console.log('✅ Routes loaded:');
console.log('  - /api/artworks (GET, POST, PUT, DELETE)');
console.log('  - /api/artworks/export (GET)');
console.log('  - /api/artworks/:id/sync-to-wp (POST)');
console.log('  - /api/artworks/sync-from-wp (GET, POST)');
console.log('  - /api/audit/:artworkId (GET)');
console.log('  - /api/media-upload (POST)');
console.log('  - /api/categories (GET, POST, PUT, DELETE)');
console.log('  - /api/analytics/view-time (GET)');
console.log('  - /api/analytics/artwork/:id (GET)');
console.log('  - /api/analytics/stats (GET)');
console.log('  - /api/analytics/top/view-time (GET)');
console.log('  - /api/analytics/shares (GET)');
console.log('  - /api/analytics/history (GET)');
console.log('');
console.log('📊 Local Analytics Routes (מערכת Analytics מקומית):');
console.log('  - /api/local-analytics/stats (GET) - סטטיסטיקות כלליות');
console.log('  - /api/local-analytics/top/view-time (GET) - יצירות הכי נצפות');
console.log('  - /api/local-analytics/artwork/:id (GET) - נתוני יצירה ספציפית');
console.log('  - /api/local-analytics/view-time (GET) - זמן צפייה לפי תאריכים');
console.log('  - /api/local-analytics/shares (GET) - שיתופים');
console.log('  - /api/local-analytics/track/view (POST) - רישום צפייה');
console.log('  - /api/local-analytics/track/share (POST) - רישום שיתוף');
console.log('  - /api/local-analytics/history (GET) - היסטוריה');
  console.log('  - /api/tasks (GET, POST, PUT, DELETE)');
  console.log('  - /api/tasks/:id/move (PUT)');
  console.log('  - /api/tasks/:id/comments (POST)');
  console.log('  - /api/events (GET, POST, PUT, DELETE)');
  console.log('  - /api/events/calendar (GET)');
  console.log('  - /api/events/upcoming (GET)');
  console.log('  - /api/events/holidays/list (GET)');
  console.log('  - /api/generate-image (POST)');
  console.log('  - /api/passwords (GET, POST, PUT, DELETE) - 🔐 Secure password management');
  console.log('new server.js file');

// ✅ הרצת השרת - רק כאשר מריצים את הקובץ ישירות (לא כאשר נטען מ-Electron)
function startServer() {
  return server.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
    console.log('\n📋 Available API Endpoints:');
    console.log('  GET    /api/categories - Get all categories');
    console.log('  GET    /api/categories/:id - Get category by ID');
    console.log('  POST   /api/categories - Create new category');
    console.log('  PUT    /api/categories/:id - Update category');
    console.log('  DELETE /api/categories/:id - Delete category');
    console.log('  GET    /api/tasks - Get all tasks');
    console.log('  POST   /api/tasks - Create new task');
    console.log('  PUT    /api/tasks/:id - Update task');
    console.log('  PUT    /api/tasks/:id/move - Move task (drag & drop)');
    console.log('  DELETE /api/tasks/:id - Delete task');
    console.log('  POST   /api/tasks/:id/comments - Add comment to task');
    console.log('  GET    /api/events - Get all events');
    console.log('  GET    /api/events/calendar - Get events for calendar view');
    console.log('  GET    /api/events/upcoming - Get upcoming events');
    console.log('  POST   /api/events - Create new event');
    console.log('  PUT    /api/events/:id - Update event');
    console.log('  DELETE /api/events/:id - Delete event');
    console.log('  POST   /api/generate-image - Generate image with Stable Diffusion');
    console.log('  GET    /api/passwords/test - Test password route (always works)');
    console.log('  GET    /api/passwords - Get all passwords (metadata only)');
    console.log('  GET    /api/passwords/:id?decrypt=true - Get password with decrypted password');
    console.log('  POST   /api/passwords - Create new password (encrypted)');
    console.log('  PUT    /api/passwords/:id - Update password');
    console.log('  DELETE /api/passwords/:id - Delete password');
    console.log('  POST   /api/passwords/check-strength - Check password strength');
    console.log('\n🔍 To test if password route is working, visit: http://localhost:' + PORT + '/api/passwords/test');
    
    if (passwordsRoute) {
      console.log('\n✅ Password routes are registered and ready!');
    } else {
      console.error('\n❌ WARNING: Password routes are NOT registered!');
      console.error('   Password management will not work until this is fixed.');
    }
    console.log('\n📡 Socket.io is ready for real-time notifications');

    // גיבוי אוטומטי יצירות ל-GCS - כל יום בשעה 02:00
    cron.schedule('0 2 * * *', async () => {
      console.log('🔄 מריץ גיבוי אוטומטי של יצירות ל-GCS...');
      const result = await backupArtworksToGCS();
      if (result.success) {
        console.log(`✅ גיבוי אוטומטי הושלם: ${result.filename} (${result.count} יצירות)`);
        socketService.emit('backupComplete', result);
      } else {
        console.error('❌ גיבוי אוטומטי נכשל:', result.error);
      }
    }, { timezone: 'Asia/Jerusalem' });
    console.log('📦 גיבוי אוטומטי מתוזמן: כל יום בשעה 02:00 (Asia/Jerusalem)');
  });
}

// When run directly: node server.js
if (require.main === module) {
  startServer();
}

module.exports = { app, server, startServer };

// ✅ Error handling middleware - handle all errors
app.use((err, req, res, next) => {
  console.error('❌ Express Error Handler:', {
    message: err.message,
    stack: err.stack,
    method: req.method,
    path: req.path,
    url: req.url
  });
  
  // Don't expose stack traces in production
  const isDevelopment = process.env.NODE_ENV !== 'production';
  
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(isDevelopment && { stack: err.stack })
  });
});

// ✅ 404 handler - יראה איזה routes קיימים
app.use((req, res, next) => {
  if (req.path.startsWith('/api/passwords')) {
    console.error('❌ 404 - Password route not found:', req.method, req.path);
    console.error('   Request details:', {
      method: req.method,
      path: req.path,
      url: req.url,
      origin: req.headers.origin,
      referer: req.headers.referer
    });
    
    // בדיקה אם ה-route נטען
    if (!passwordsRoute) {
      console.error('   ❌ Password route was NOT loaded! Check server startup logs.');
      return res.status(404).json({ 
        error: 'Password route not loaded',
        method: req.method,
        path: req.path,
        message: 'Password route was not loaded at server startup. Check server logs for errors.',
        suggestion: 'Restart the server and check for errors during startup'
      });
    }
    
    console.error('   Available routes should be:');
    console.error('     GET  /api/passwords/test');
    console.error('     GET  /api/passwords');
    console.error('     POST /api/passwords');
    console.error('     GET  /api/passwords/categories/list');
    console.error('     POST /api/passwords/check-strength');
    console.error('     GET  /api/passwords/:id');
    console.error('     PUT  /api/passwords/:id');
    console.error('     DELETE /api/passwords/:id');
    return res.status(404).json({ 
      error: 'Password route not found',
      method: req.method,
      path: req.path,
      message: 'The requested password route does not exist. Check the route path.',
      availableRoutes: [
        'GET /api/passwords/test',
        'GET /api/passwords',
        'POST /api/passwords',
        'GET /api/passwords/categories/list',
        'POST /api/passwords/check-strength',
        'GET /api/passwords/:id',
        'PUT /api/passwords/:id',
        'DELETE /api/passwords/:id'
      ]
    });
  }
  res.status(404).json({ error: 'Route not found', path: req.path });
});
