const express = require('express');
const router = express.Router();
const axios = require('axios');
const { getValidToken, refreshToken, clearTokenCache } = require('../utils/tokenManager');

const WP_CATEGORIES_URL = 'https://ebartocp.com/wp-json/wp/v2/artwork_category';

// GET - קבלת כל הקטגוריות
router.get('/', async (req, res) => {
  try {
    console.log('📥 GET /api/categories - נקרא');
    
    // קבלת טוקן תקף (יחדש אוטומטית אם צריך)
    const token = await getValidToken();

    console.log('🔄 שולח בקשה לוורדפרס:', WP_CATEGORIES_URL);
    const response = await axios.get(WP_CATEGORIES_URL, {
      headers: {
        Authorization: `Bearer ${token}`
      },
      params: {
        per_page: 100,
        orderby: 'name',
        order: 'asc'
      }
    });

    console.log('✅ קיבלתי', response.data.length, 'קטגוריות מוורדפרס');
    res.json(response.data);
  } catch (err) {
    // אם הטוקן פג תוקף, ננקה את ה-cache וננסה שוב
    if (err.response?.status === 403 && (err.response?.data?.code === 'jwt_auth_invalid_token' || err.response?.data?.message?.includes('Expired') || err.response?.data?.message?.includes('expired'))) {
      console.log('⚠️ Token expired (403), forcing token refresh...');
      
      try {
        // נאלץ רענון טוקן
        const newToken = await refreshToken();
        console.log('🔄 Retrying request with refreshed token...');
        const retryResponse = await axios.get(WP_CATEGORIES_URL, {
          headers: {
            Authorization: `Bearer ${newToken}`
          },
          params: {
            per_page: 100,
            orderby: 'name',
            order: 'asc'
          }
        });
        console.log('✅ קיבלתי', retryResponse.data.length, 'קטגוריות מוורדפרס (after token refresh)');
        return res.json(retryResponse.data);
      } catch (retryErr) {
        console.error('❌ שגיאה גם אחרי רענון טוקן:', retryErr.message);
        if (retryErr.response) {
          console.error('📋 Retry error details:', retryErr.response.status, retryErr.response.data);
        }
        // אם זו שגיאת authentication, נזרוק אותה
        if (retryErr.message.includes('Authentication failed') || retryErr.message.includes('Invalid credentials')) {
          return res.status(401).json({
            error: 'Authentication failed',
            message: 'Please check WP_USERNAME and WP_PASSWORD in .env file',
            details: retryErr.message
          });
        }
      }
    }
    
    // אם יש שגיאה אחרת, נבדוק אם זה קשור לטוקן
    if (err.response?.status === 401 || err.response?.status === 403) {
      console.log('⚠️ Authentication error detected, attempting token refresh...');
      try {
        const newToken = await refreshToken();
        console.log('🔄 Retrying request with refreshed token...');
        const retryResponse = await axios.get(WP_CATEGORIES_URL, {
          headers: {
            Authorization: `Bearer ${newToken}`
          },
          params: {
            per_page: 100,
            orderby: 'name',
            order: 'asc'
          }
        });
        console.log('✅ קיבלתי', retryResponse.data.length, 'קטגוריות מוורדפרס (after token refresh)');
        return res.json(retryResponse.data);
      } catch (retryErr) {
        console.error('❌ שגיאה גם אחרי רענון טוקן:', retryErr.message);
        if (retryErr.message.includes('Authentication failed') || retryErr.message.includes('Invalid credentials')) {
          return res.status(401).json({
            error: 'Authentication failed',
            message: 'Please check WP_USERNAME and WP_PASSWORD in .env file',
            details: retryErr.message
          });
        }
      }
    }
    
    console.error('❌ שגיאה בשליפת קטגוריות:', err.message);
    if (err.response) {
      console.error('📋 פרטי שגיאה:', {
        status: err.response.status,
        statusText: err.response.statusText,
        data: err.response.data,
        url: err.config?.url
      });
    } else {
      console.error('📋 Error (no response):', err.message);
    }
    
    const statusCode = err.response?.status || 500;
    res.status(statusCode).json({ 
      error: err.message,
      details: err.response?.data,
      status: statusCode
    });
  }
});

// GET - קבלת קטגוריה ספציפית
router.get('/:id', async (req, res) => {
  try {
    const token = await getValidToken();

    const response = await axios.get(`${WP_CATEGORIES_URL}/${req.params.id}`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    res.json(response.data);
  } catch (err) {
    console.error('❌ שגיאה בשליפת קטגוריה:', err.response?.data || err.message);
    res.status(500).json({ 
      error: err.message,
      details: err.response?.data 
    });
  }
});

// POST - יצירת קטגוריה חדשה
router.post('/', async (req, res) => {
  try {
    const token = await getValidToken();

    const { name, description, slug, parent } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'שם הקטגוריה הוא שדה חובה' });
    }

    const response = await axios.post(WP_CATEGORIES_URL, {
      name,
      description: description || '',
      slug: slug || name.toLowerCase().replace(/\s+/g, '-'),
      parent: parent || 0
    }, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ קטגוריה נוצרה:', response.data.name);
    res.json(response.data);
  } catch (err) {
    console.error('❌ שגיאה ביצירת קטגוריה:', err.response?.data || err.message);
    res.status(500).json({ 
      error: err.message,
      details: err.response?.data 
    });
  }
});

// PUT - עדכון קטגוריה
router.put('/:id', async (req, res) => {
  try {
    const token = await getValidToken();

    const { name, description, slug, parent } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (slug) updateData.slug = slug;
    if (parent !== undefined) updateData.parent = parent;

    const response = await axios.post(`${WP_CATEGORIES_URL}/${req.params.id}`, updateData, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ קטגוריה עודכנה:', response.data.name);
    res.json(response.data);
  } catch (err) {
    console.error('❌ שגיאה בעדכון קטגוריה:', err.response?.data || err.message);
    res.status(500).json({ 
      error: err.message,
      details: err.response?.data 
    });
  }
});

// DELETE - מחיקת קטגוריה
router.delete('/:id', async (req, res) => {
  try {
    const token = await getValidToken();

    const response = await axios.delete(`${WP_CATEGORIES_URL}/${req.params.id}`, {
      headers: {
        Authorization: `Bearer ${token}`
      },
      params: {
        force: true // מחיקה קבועה (לא רק העברה לזבל)
      }
    });

    console.log('✅ קטגוריה נמחקה:', req.params.id);
    res.json({ success: true, deleted: response.data });
  } catch (err) {
    console.error('❌ שגיאה במחיקת קטגוריה:', err.response?.data || err.message);
    res.status(500).json({ 
      error: err.message,
      details: err.response?.data 
    });
  }
});

module.exports = router;

