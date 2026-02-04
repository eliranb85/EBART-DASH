const express = require('express');
const router = express.Router();
const Analytics = require('../models/Analytics');
const Artwork = require('../models/Artwork');

// POST - רישום צפייה ביצירה
router.post('/track/view', async (req, res) => {
  try {
    const { artworkId, artworkTitle, artworkUrl, viewTime } = req.body;
    
    await Analytics.create({
      dataType: 'view-time',
      viewTime: {
        artworkId: parseInt(artworkId),
        viewTime: viewTime || 0,
        views: 1,
        date: new Date()
      },
      rawData: { 
        artworkId, 
        artworkTitle: artworkTitle || 'יצירה לא ידועה',
        artworkUrl: artworkUrl || '',
        viewTime, 
        timestamp: new Date() 
      }
    });
    
    console.log(`🎨 צפייה ביצירה נרשמה: "${artworkTitle}" (${viewTime}s)`);
    res.json({ success: true, message: `צפייה נרשמה: ${artworkTitle}` });
  } catch (err) {
    console.error('❌ שגיאה ברישום צפייה:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST - רישום שיתוף
router.post('/track/share', async (req, res) => {
  try {
    const { artworkId, platform } = req.body;
    
    await Analytics.create({
      dataType: 'shares',
      shares: {
        platform: platform || 'unknown',
        count: 1,
        date: new Date()
      },
      rawData: { artworkId, platform, timestamp: new Date() }
    });
    
    res.json({ success: true });
  } catch (err) {
    console.error('❌ שגיאה ברישום שיתוף:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST - רישום צפייה בעמוד גלריה
router.post('/track/gallery-view', async (req, res) => {
  try {
    const { pageUrl, viewTime } = req.body;
    
    await Analytics.create({
      dataType: 'gallery-view',
      viewTime: {
        artworkId: 0, // 0 = עמוד גלריה, לא יצירה ספציפית
        viewTime: viewTime || 0,
        views: 1,
        date: new Date()
      },
      rawData: { 
        pageUrl, 
        viewTime, 
        type: 'gallery',
        timestamp: new Date() 
      }
    });
    
    console.log(`📊 צפייה בגלריה נרשמה: ${pageUrl} (${viewTime}s)`);
    res.json({ success: true, message: 'צפייה בגלריה נרשמה' });
  } catch (err) {
    console.error('❌ שגיאה ברישום צפייה בגלריה:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST - רישום קליק על יצירה בגלריה
router.post('/track/gallery-click', async (req, res) => {
  try {
    const { artworkUrl, artworkSlug, artworkTitle, galleryUrl } = req.body;
    
    await Analytics.create({
      dataType: 'gallery-click',
      rawData: { 
        artworkUrl,
        artworkSlug,
        artworkTitle,
        galleryUrl,
        type: 'gallery-click',
        timestamp: new Date() 
      }
    });
    
    console.log(`🔍 קליק על יצירה נרשם: ${artworkTitle} מ-${galleryUrl}`);
    res.json({ success: true, message: 'קליק נרשם' });
  } catch (err) {
    console.error('❌ שגיאה ברישום קליק:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET - סטטיסטיקות כלליות מהמערכת המקומית
router.get('/stats', async (req, res) => {
  try {
    console.log('📊 מחשב סטטיסטיקות כלליות...');
    
    // ספירת כל הצפיות
    const totalViewsCount = await Analytics.countDocuments({ 
      dataType: 'view-time' 
    });
    
    // חישוב זמן צפייה כולל וממוצע
    const viewTimeData = await Analytics.aggregate([
      { $match: { dataType: 'view-time' } },
      {
        $group: {
          _id: null,
          total_view_time: { $sum: '$viewTime.viewTime' },
          total_views: { $sum: '$viewTime.views' }
        }
      }
    ]);
    
    // ספירת יצירות ייחודיות שנצפו
    const uniqueArtworks = await Analytics.aggregate([
      { $match: { dataType: 'view-time' } },
      {
        $group: {
          _id: '$viewTime.artworkId'
        }
      },
      {
        $count: 'total'
      }
    ]);
    
    // ספירת שיתופים לפי פלטפורמה
    const sharesByPlatform = await Analytics.aggregate([
      { $match: { dataType: 'shares' } },
      {
        $group: {
          _id: '$shares.platform',
          count: { $sum: '$shares.count' }
        }
      }
    ]);
    
    const stats = viewTimeData[0] || { total_view_time: 0, total_views: 0 };
    const uniqueCount = uniqueArtworks[0]?.total || 0;
    
    // המרת שיתופים לאובייקט
    const sharesObject = {};
    sharesByPlatform.forEach(item => {
      sharesObject[item._id] = item.count;
    });
    
    const totalShares = sharesByPlatform.reduce((sum, item) => sum + item.count, 0);
    
    const result = {
      total_views: stats.total_views || 0,
      total_view_time: Math.round(stats.total_view_time || 0),
      average_view_time: stats.total_views > 0 
        ? Math.round(stats.total_view_time / stats.total_views) 
        : 0,
      unique_artworks: uniqueCount,
      total_shares: totalShares,
      shares_by_platform: {
        facebook: sharesObject.facebook || 0,
        twitter: sharesObject.twitter || 0,
        linkedin: sharesObject.linkedin || 0,
        whatsapp: sharesObject.whatsapp || 0
      }
    };
    
    console.log('✅ סטטיסטיקות נשלפו:', result);
    res.json(result);
  } catch (err) {
    console.error('❌ שגיאה בשליפת סטטיסטיקות:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET - יצירות הכי נצפות
router.get('/top/view-time', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    console.log(`📊 מחפש את ${limit} היצירות הכי נצפות...`);
    
    const topArtworks = await Analytics.aggregate([
      { $match: { dataType: 'view-time' } },
      {
        $group: {
          _id: '$viewTime.artworkId',
          views: { $sum: '$viewTime.views' },
          total_time: { $sum: '$viewTime.viewTime' },
          avg_time: { $avg: '$viewTime.viewTime' }
        }
      },
      { $sort: { views: -1 } },
      { $limit: limit }
    ]);
    
    console.log(`✅ נמצאו ${topArtworks.length} יצירות`);
    
    // הוסף מידע על היצירות מהמסד נתונים
    const enrichedArtworks = await Promise.all(
      topArtworks.map(async (artwork) => {
        const artworkData = await Artwork.findOne({ 
          wpId: artwork._id 
        }).select('title artistName');
        
        return {
          artwork_id: artwork._id,
          artwork_title: artworkData?.title || `Artwork #${artwork._id}`,
          artist: artworkData?.artistName || 'Unknown',
          views: artwork.views,
          total_time: Math.round(artwork.total_time),
          avg_time: Math.round(artwork.avg_time)
        };
      })
    );
    
    res.json(enrichedArtworks);
  } catch (err) {
    console.error('❌ שגיאה בשליפת יצירות נצפות:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET - נתוני יצירה ספציפית
router.get('/artwork/:id', async (req, res) => {
  try {
    const artworkId = parseInt(req.params.id);
    console.log(`📊 מחפש נתונים ליצירה ${artworkId}...`);
    
    const stats = await Analytics.aggregate([
      { 
        $match: { 
          dataType: 'view-time',
          'viewTime.artworkId': artworkId
        } 
      },
      {
        $group: {
          _id: null,
          total_views: { $sum: '$viewTime.views' },
          total_view_time: { $sum: '$viewTime.viewTime' },
          average_view_time: { $avg: '$viewTime.viewTime' },
          last_viewed: { $max: '$viewTime.date' }
        }
      }
    ]);
    
    // מצא את היצירה
    const artwork = await Artwork.findOne({ wpId: artworkId });
    
    if (stats.length === 0) {
      return res.json({
        artwork_id: artworkId,
        artwork_title: artwork?.title || `Artwork #${artworkId}`,
        total_views: 0,
        total_view_time: 0,
        average_view_time: 0,
        last_viewed: null
      });
    }
    
    const result = {
      artwork_id: artworkId,
      artwork_title: artwork?.title || `Artwork #${artworkId}`,
      artist: artwork?.artistName || 'Unknown',
      total_views: stats[0].total_views,
      total_view_time: Math.round(stats[0].total_view_time),
      average_view_time: Math.round(stats[0].average_view_time),
      last_viewed: stats[0].last_viewed
    };
    
    console.log('✅ נתוני יצירה נשלפו:', result);
    res.json(result);
  } catch (err) {
    console.error('❌ שגיאה בשליפת נתוני יצירה:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET - נתוני זמן צפייה לפי תאריכים
router.get('/view-time', async (req, res) => {
  try {
    const { date_from, date_to } = req.query;
    console.log(`📊 מחפש נתוני זמן צפייה מ-${date_from || 'התחלה'} עד ${date_to || 'עכשיו'}...`);
    
    const matchConditions = { dataType: 'view-time' };
    
    if (date_from || date_to) {
      matchConditions['viewTime.date'] = {};
      if (date_from) {
        matchConditions['viewTime.date'].$gte = new Date(date_from);
      }
      if (date_to) {
        matchConditions['viewTime.date'].$lte = new Date(date_to);
      }
    }
    
    const viewTimeData = await Analytics.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: {
            artworkId: '$viewTime.artworkId',
            date: { $dateToString: { format: '%Y-%m-%d', date: '$viewTime.date' } }
          },
          views: { $sum: '$viewTime.views' },
          total_view_time: { $sum: '$viewTime.viewTime' }
        }
      },
      {
        $project: {
          _id: 0,
          artwork_id: '$_id.artworkId',
          date: '$_id.date',
          views: 1,
          view_time: '$total_view_time'
        }
      },
      { $sort: { date: -1 } },
      { $limit: 100 }
    ]);
    
    console.log(`✅ נמצאו ${viewTimeData.length} רשומות`);
    res.json(viewTimeData);
  } catch (err) {
    console.error('❌ שגיאה בשליפת נתוני זמן צפייה:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET - שיתופים לפי פלטפורמה
router.get('/shares', async (req, res) => {
  try {
    const { platform } = req.query;
    console.log(`📊 מחפש נתוני שיתופים${platform ? ` ב-${platform}` : ''}...`);
    
    const matchConditions = { dataType: 'shares' };
    if (platform) {
      matchConditions['shares.platform'] = platform;
    }
    
    const sharesData = await Analytics.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: '$shares.platform',
          total_shares: { $sum: '$shares.count' },
          last_share: { $max: '$shares.date' }
        }
      }
    ]);
    
    // המרת התוצאות לפורמט נוח
    const result = {
      total_shares: 0
    };
    
    sharesData.forEach(item => {
      result[item._id] = item.total_shares;
      result.total_shares += item.total_shares;
    });
    
    console.log('✅ נתוני שיתופים נשלפו:', result);
    res.json(result);
  } catch (err) {
    console.error('❌ שגיאה בשליפת נתוני שיתופים:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET - היסטוריה של נתונים אנליטיים
router.get('/history', async (req, res) => {
  try {
    const { dataType, limit = 50 } = req.query;
    const query = {};
    if (dataType) query.dataType = dataType;

    const data = await Analytics.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json(data);
  } catch (err) {
    console.error('❌ שגיאה בשליפת היסטוריה:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE - ניקוי נתונים ישנים (אופציונלי)
router.delete('/cleanup', async (req, res) => {
  try {
    const { days = 90 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));
    
    const result = await Analytics.deleteMany({
      createdAt: { $lt: cutoffDate }
    });
    
    console.log(`🗑️ נוקו ${result.deletedCount} רשומות ישנות מ-${cutoffDate.toLocaleDateString()}`);
    res.json({ 
      success: true, 
      deletedCount: result.deletedCount,
      message: `נוקו ${result.deletedCount} רשומות ישנות מ-${days} ימים`
    });
  } catch (err) {
    console.error('❌ שגיאה בניקוי נתונים:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
