const express = require('express');
const router = express.Router();
const { generateArtworkTitles, generateSingleTitle, testConnection } = require('../services/artworkTitleGenerator');

// 🎨 יצירת 5 הצעות לשם
router.post('/generate', async (req, res) => {
  try {
    const { artworkData, imageBase64 } = req.body;
    
    console.log('📝 מייצר שמות ליצירה:', {
      title: artworkData?.title,
      type: artworkData?.type,
      hasDescription: !!artworkData?.description,
      hasImage: !!imageBase64
    });
    
    const titles = await generateArtworkTitles(artworkData || req.body, imageBase64);
    
    console.log('✅ שולח תשובה ללקוח:', { success: true, count: titles.length });
    
    res.status(200).json({
      success: true,
      titles: titles,
      count: titles.length
    });
    
    console.log('✅ תשובה נשלחה בהצלחה');

  } catch (error) {
    console.error('❌ שגיאה בהפקת שמות:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 🎯 יצירת שם בודד לפי סטייל
router.post('/generate-single', async (req, res) => {
  try {
    const { artworkData, style } = req.body;
    
    console.log('📝 מייצר שם בודד, סטייל:', style);
    
    const title = await generateSingleTitle(artworkData, style);
    
    res.json({
      success: true,
      title: title
    });

  } catch (error) {
    console.error('❌ שגיאה בהפקת שם:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ✅ בדיקת חיבור
router.get('/test', async (req, res) => {
  try {
    const result = await testConnection();
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Artwork Title Generator API is working! ✅',
        geminiConnected: true
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Gemini API connection failed',
        error: result.error
      });
    }
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
