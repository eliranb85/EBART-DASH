const express = require('express');
const router = express.Router();
const syncArtworks = require('../controllers/syncController');
const getJWTToken = require('../utils/getJWTToken');
const { getValidToken } = require('../utils/tokenManager');
const socketService = require('../services/socketService');

// בדיקה שהנתיב עובד
router.get('/sync-from-wp', (req, res) => {
  res.json({ 
    message: 'Sync endpoint is available. Use POST to sync.',
    hasToken: !!(process.env.WP_JWT_TOKEN || process.env.JWT_TOKEN),
    hasCredentials: !!(process.env.WP_USERNAME && process.env.WP_PASSWORD)
  });
});

// סנכרון מ-WordPress ל-MongoDB
router.post('/sync-from-wp', async (req, res) => {
  try {
    // קבלת טוקן תקף (יחדש אוטומטית אם צריך)
    let token;
    try {
      token = await getValidToken();
    } catch (tokenError) {
      return res.status(500).json({ 
        error: 'Failed to obtain JWT token. Please set WP_JWT_TOKEN in environment variables or check WP_USERNAME and WP_PASSWORD.',
        details: tokenError.message
      });
    }

    console.log('🔄 Starting sync from WordPress...');
    const result = await syncArtworks(token);
    socketService.emit('syncComplete', result);

    res.json({
      success: true,
      message: `Sync completed: ${result.synced} artworks processed`,
      ...result
    });
  } catch (err) {
    console.error('❌ Sync error:', err.message);
    
    // טיפול בשגיאות ספציפיות
    let statusCode = 500;
    let errorMessage = err.message;
    
    if (err.message.includes('JWT is not configured properly')) {
      statusCode = 503;
      errorMessage = 'WordPress JWT plugin is not configured properly. Please contact the WordPress admin.';
    } else if (err.message.includes('Invalid or expired')) {
      statusCode = 401;
      errorMessage = 'JWT token is invalid or expired. Please update WP_JWT_TOKEN in your .env file.';
    }
    
    res.status(statusCode).json({ 
      error: errorMessage,
      success: false,
      details: err.message
    });
  }
});

module.exports = router;

