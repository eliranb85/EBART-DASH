const express = require('express');
const router = express.Router();
const axios = require('axios');
const Analytics = require('../models/Analytics');
const { getValidToken } = require('../utils/tokenManager');

const WP_ANALYTICS_BASE = 'https://ebartocp.com/wp-json/gallery-analytics/v1';

// GET - קבלת כל נתוני זמן הצפייה
router.get('/view-time', async (req, res) => {
  try {
    const token = await getValidToken();

    const { date_from, date_to } = req.query;
    let url = `${WP_ANALYTICS_BASE}/view-time`;
    const params = {};
    if (date_from) params.date_from = date_from;
    if (date_to) params.date_to = date_to;

    const response = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` },
      params
    });

    // שמירה ב-MongoDB
    await Analytics.create({
      dataType: 'view-time',
      rawData: response.data,
      dateFrom: date_from ? new Date(date_from) : null,
      dateTo: date_to ? new Date(date_to) : null,
      viewTime: response.data
    });

    res.json(response.data);
  } catch (err) {
    console.error('❌ שגיאה בשליפת נתוני זמן צפייה:', err.response?.data || err.message);
    res.status(500).json({ 
      error: err.message,
      details: err.response?.data 
    });
  }
});

// GET - נתוני יצירה ספציפית
router.get('/artwork/:id', async (req, res) => {
  try {
    const token = await getValidToken();

    const response = await axios.get(`${WP_ANALYTICS_BASE}/artwork/${req.params.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    // שמירה ב-MongoDB
    await Analytics.create({
      dataType: 'artwork-stats',
      rawData: response.data,
      artworkStats: {
        artworkId: parseInt(req.params.id),
        ...response.data
      }
    });

    res.json(response.data);
  } catch (err) {
    console.error('❌ שגיאה בשליפת נתוני יצירה:', err.response?.data || err.message);
    res.status(500).json({ 
      error: err.message,
      details: err.response?.data 
    });
  }
});

// GET - סטטיסטיקות כלליות
router.get('/stats', async (req, res) => {
  try {
    const token = await getValidToken();

    const response = await axios.get(`${WP_ANALYTICS_BASE}/stats`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    // שמירה ב-MongoDB
    await Analytics.create({
      dataType: 'general-stats',
      rawData: response.data,
      generalStats: response.data
    });

    res.json(response.data);
  } catch (err) {
    console.error('❌ שגיאה בשליפת סטטיסטיקות:', err.response?.data || err.message);
    res.status(500).json({ 
      error: err.message,
      details: err.response?.data 
    });
  }
});

// GET - 10 היצירות הכי נצפות
router.get('/top/view-time', async (req, res) => {
  try {
    const token = await getValidToken();

    const limit = req.query.limit || 10;
    const response = await axios.get(`${WP_ANALYTICS_BASE}/top/view-time`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { limit }
    });

    // שמירה ב-MongoDB
    await Analytics.create({
      dataType: 'top-artworks',
      rawData: response.data,
      topArtworks: Array.isArray(response.data) ? response.data : []
    });

    res.json(response.data);
  } catch (err) {
    console.error('❌ שגיאה בשליפת יצירות נצפות:', err.response?.data || err.message);
    res.status(500).json({ 
      error: err.message,
      details: err.response?.data 
    });
  }
});

// GET - שיתופים בפייסבוק
router.get('/shares', async (req, res) => {
  try {
    const token = await getValidToken();

    const { platform } = req.query;
    const response = await axios.get(`${WP_ANALYTICS_BASE}/shares`, {
      headers: { Authorization: `Bearer ${token}` },
      params: platform ? { platform } : {}
    });

    // שמירה ב-MongoDB
    await Analytics.create({
      dataType: 'shares',
      rawData: response.data,
      shares: {
        platform: platform || 'all',
        ...response.data
      }
    });

    res.json(response.data);
  } catch (err) {
    console.error('❌ שגיאה בשליפת שיתופים:', err.response?.data || err.message);
    res.status(500).json({ 
      error: err.message,
      details: err.response?.data 
    });
  }
});

// GET - קבלת נתונים מהיסטוריה (מ-MongoDB)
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
    console.error('❌ שגיאה בשליפת היסטוריה:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;




