const express = require('express');
const router = express.Router();
const Artwork = require('../models/Artwork');
const axios = require('axios');
const { getValidToken } = require('../utils/tokenManager');

router.post('/:id/sync-to-wp', async (req, res) => {
  try {
    console.log('📥 Received sync request for artwork ID:', req.params.id);
    console.log('📋 Request body:', JSON.stringify(req.body, null, 2));
    
    const artwork = await Artwork.findById(req.params.id);
    if (!artwork) {
      console.error('❌ Artwork not found:', req.params.id);
      return res.status(404).json({ error: 'Artwork not found' });
    }

    console.log('🔑 Getting valid token...');
    console.log('🔍 Current env vars - WP_USERNAME:', process.env.WP_USERNAME ? 'SET' : 'NOT SET', 'WP_PASSWORD:', process.env.WP_PASSWORD ? 'SET' : 'NOT SET');
    let token;
    try {
      token = await getValidToken();
      console.log('✅ Token obtained');
    } catch (tokenError) {
      console.error('❌ Failed to get token:', tokenError.message);
      console.error('❌ Token error stack:', tokenError.stack);
      console.error('🔍 Env vars at error time:', {
        WP_USERNAME: process.env.WP_USERNAME ? `SET (${process.env.WP_USERNAME})` : 'NOT SET',
        WP_PASSWORD: process.env.WP_PASSWORD ? 'SET (length: ' + process.env.WP_PASSWORD.length + ')' : 'NOT SET'
      });
      
      // אם השגיאה היא על טוקן ישן, נסה שוב עם force refresh
      if (tokenError.message.includes('JWT Token from env is invalid') || tokenError.message.includes('Token from env')) {
        console.log('🔄 Retrying with force refresh...');
        try {
          const { refreshToken } = require('../utils/tokenManager');
          token = await refreshToken();
          console.log('✅ Token obtained after retry');
        } catch (retryError) {
          console.error('❌ Retry also failed:', retryError.message);
          return res.status(500).json({ 
            error: 'Failed to get authentication token',
            details: retryError.message
          });
        }
      } else {
        return res.status(500).json({ 
          error: 'Failed to get authentication token',
          details: tokenError.message
        });
      }
    }

    const wpId = artwork.wpId;
    if (!wpId) {
      console.error('❌ Artwork has no WordPress ID');
      return res.status(400).json({ error: 'Artwork has no WordPress ID' });
    }
    
    console.log('📝 WordPress ID:', wpId);

    // שימוש בנתונים מהבקשה אם הם קיימים, אחרת מהמסד הנתונים
    const price = req.body.price !== undefined ? req.body.price : artwork.price;
    const priceIls = req.body.priceIls !== undefined ? req.body.priceIls : artwork.priceIls;
    const saleStatus = req.body.saleStatus || artwork.saleStatus;
    const height = req.body.height !== undefined ? req.body.height : artwork.height;
    const width = req.body.width !== undefined ? req.body.width : artwork.width;
    const year = req.body.year !== undefined ? req.body.year : artwork.year;
    const unit = req.body.unit || artwork.unit;
    const currency = req.body.currency || artwork.currency;
    const inventory = req.body.inventory !== undefined ? req.body.inventory : artwork.inventory;
    const location = req.body.location !== undefined ? req.body.location : artwork.location;
    const artistName = req.body.artistName !== undefined ? req.body.artistName : artwork.artistName;
    const medium = req.body.medium !== undefined ? req.body.medium : artwork.medium;
    const description = req.body.description !== undefined ? req.body.description : artwork.description;
    const quote = req.body.quote !== undefined ? req.body.quote : artwork.quote;
    const cta = req.body.cta !== undefined ? req.body.cta : artwork.cta;
    const cta2 = req.body.cta2 !== undefined ? req.body.cta2 : artwork.cta2;
    const order = req.body.order !== undefined ? req.body.order : artwork.order;

    const meta = {
      _artwork_price: String(price || ''),
      _artwork_price_ils: String(priceIls || ''),
      // גם בלי underscore - WordPress צריך את זה לעדכון (לפעמים REST API לא מעדכן שדות עם underscore)
      artwork_price_ils: String(priceIls || ''),
      // גם דרך ACF אם קיים
      acf: {
        artwork_price_ils: String(priceIls || ''),
        _artwork_price_ils: String(priceIls || '')
      },
      _artwork_is_sold: saleStatus === 'נמכר' ? '1' : '0',
      _artwork_height: String(height || ''),
      _artwork_width: String(width || ''),
      _artwork_year: String(year || ''),
      _artwork_dimensions_unit: String(unit || ''),
      _artwork_currency: String(currency || ''),
      _artwork_inventory_number: String(inventory || ''),
      _artwork_location: String(location || ''),
      _artwork_artist_name: String(artistName || ''),
      _artwork_medium: String(medium || ''),
      _artwork_description: String(description || ''),
      _artwork_quote: String(quote || ''),
      _artwork_cta: String(cta || ''),
      _artwork_cta_2: String(cta2 || ''),
      _artwork_order: String(order || ''),
      _artwork_artist_name_he: String(artwork.artistNameHe || ''),
      _artwork_year_he: String(artwork.yearHe || ''),
      _artwork_location_he: String(artwork.locationHe || ''),
      _artwork_description_he: String(artwork.descriptionHe || ''),
      _artwork_inventory_number_he: String(artwork.inventoryHe || '')
    };

    console.log(`🛰️ שולח לוורדפרס (WP ID: ${wpId}, MongoDB ID: ${artwork._id})`);
    console.log('📤 Meta fields:', JSON.stringify(meta, null, 2));

    const wpUrl = `https://ebartocp.com/wp-json/wp/v2/gallery_artwork/${wpId}`;
    const wpPayload = {
      title: req.body.title || artwork.title,
      excerpt: req.body.excerpt || artwork.excerpt,
      status: req.body.status || artwork.status || 'publish',
      meta
    };
    
    // ודא ש-artwork_price_ils נשלח גם בלי underscore (WordPress REST API לפעמים לא מעדכן שדות עם underscore)
    // הוספת שדה נוסף ל-meta אם הוא לא קיים
    if (!wpPayload.meta.artwork_price_ils && priceIls) {
      wpPayload.meta.artwork_price_ils = String(priceIls);
    }
    
    // לוגים מפורטים על המחיר בשקלים
    console.log('💰 Price ILS details:');
    console.log('  - priceIls value:', priceIls);
    console.log('  - _artwork_price_ils in meta:', wpPayload.meta._artwork_price_ils);
    console.log('  - artwork_price_ils in meta:', wpPayload.meta.artwork_price_ils);
    
    console.log('🌐 WordPress URL:', wpUrl);
    console.log('📦 WordPress payload:', JSON.stringify(wpPayload, null, 2));

    // שימוש ב-PUT לעדכון (לא POST)
    let response;
    try {
      response = await axios.put(
        wpUrl,
        wpPayload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000,
          validateStatus: function (status) {
            return status < 500; // לא לזרוק שגיאה על 4xx
          }
        }
      );
      
      console.log('📥 WordPress response status:', response.status);
      console.log('📥 WordPress response data:', JSON.stringify(response.data, null, 2));
      
      // בדיקה ספציפית של artwork_price_ils בתגובה
      if (response.data) {
        const responsePriceIls = response.data._artwork_price_ils || response.data.meta?._artwork_price_ils;
        console.log('🔍 _artwork_price_ils in response:', responsePriceIls);
        console.log('🔍 Expected value:', String(priceIls || ''));
        
        // אם השדה לא התעדכן, ננסה לעדכן אותו ישירות דרך custom endpoint
        if (responsePriceIls !== String(priceIls || '')) {
          console.log('⚠️ _artwork_price_ils לא התעדכן דרך REST API! ננסה לעדכן דרך custom endpoint...');
          
          // ננסה לעדכן דרך custom endpoint מהקובץ PHP
          try {
            // ננסה דרך custom endpoint מהקובץ PHP (POST בלבד לפי הקוד PHP)
            const customUrl = `https://ebartocp.com/wp-json/gallery-artwork/v1/artworks/${wpId}/meta`;
            const customPayload = {
              _artwork_price_ils: String(priceIls || ''),
              artwork_price_ils: String(priceIls || '')
            };
            
            console.log('🔄 Attempting to update via custom endpoint:', customUrl);
            console.log('📤 Custom payload:', JSON.stringify(customPayload, null, 2));
            
            const customResponse = await axios.post(
              customUrl,
              customPayload,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json'
                },
                timeout: 30000,
                validateStatus: function (status) {
                  return status < 500;
                }
              }
            );
            
            console.log('✅ Custom endpoint response:', customResponse.status);
            console.log('📥 Custom endpoint data:', JSON.stringify(customResponse.data, null, 2));
            
            if (customResponse.status === 200 && customResponse.data && customResponse.data.success) {
              console.log('✅ _artwork_price_ils updated successfully via custom endpoint!');
              console.log('📊 Updated value:', customResponse.data._artwork_price_ils);
            }
          } catch (customError) {
            console.error('❌ Custom endpoint failed');
            console.error('   Status:', customError.response?.status);
            console.error('   Error data:', JSON.stringify(customError.response?.data || {}, null, 2));
            console.error('   Error message:', customError.message);
            
            if (customError.response?.status === 404) {
              console.error('⚠️ Endpoint not found - make sure the PHP plugin is active and the route is registered');
              console.error('⚠️ Expected route: POST /wp-json/gallery-artwork/v1/artworks/{id}/meta');
            } else if (customError.response?.status === 403) {
              console.error('⚠️ Permission denied - check JWT token and user permissions');
            }
            
            // ננסה דרך ACF API אם קיים
            try {
              const acfUrl = `https://ebartocp.com/wp-json/acf/v3/gallery_artwork/${wpId}`;
              const acfPayload = {
                fields: {
                  artwork_price_ils: String(priceIls || ''),
                  _artwork_price_ils: String(priceIls || '')
                }
              };
              
              const acfResponse = await axios.put(
                acfUrl,
                acfPayload,
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                  },
                  timeout: 30000,
                  validateStatus: function (status) {
                    return status < 500;
                  }
                }
              );
              
              console.log('✅ ACF update response:', acfResponse.status, acfResponse.data);
            } catch (acfError) {
              console.error('❌ ACF API also failed:', acfError.response?.status, acfError.response?.data || acfError.message);
              console.log('⚠️ Note: WordPress REST API does not update protected meta fields (starting with _)');
              console.log('⚠️ Solution: Add a custom endpoint in WordPress plugin to update _artwork_price_ils');
              console.log('⚠️ The field needs to be updated via update_post_meta() in WordPress, not through REST API meta object');
            }
          }
        } else {
          console.log('✅ _artwork_price_ils updated successfully!');
        }
      }
      
      if (response.status !== 200) {
        console.error('⚠️ WordPress returned non-200 status:', response.status);
        console.error('📋 Response data:', response.data);
        return res.status(response.status).json({
          error: 'WordPress API error',
          status: response.status,
          details: response.data
        });
      }
    } catch (wpError) {
      console.error('❌ WordPress API error:', wpError.message);
      if (wpError.response) {
        console.error('📋 WordPress error status:', wpError.response.status);
        console.error('📋 WordPress error data:', wpError.response.data);
        return res.status(wpError.response.status || 500).json({
          error: 'WordPress API error',
          status: wpError.response.status,
          details: wpError.response.data || wpError.message
        });
      } else if (wpError.request) {
        console.error('❌ No response from WordPress');
        return res.status(500).json({
          error: 'No response from WordPress',
          details: wpError.message
        });
      } else {
        console.error('❌ Request setup error:', wpError.message);
        return res.status(500).json({
          error: 'Request setup error',
          details: wpError.message
        });
      }
    }

    res.json({ 
      success: true, 
      wpId, 
      updated: true,
      message: 'Artwork updated successfully in WordPress'
    });
  } catch (err) {
    console.error('❌ שגיאה בסנכרון לוורדפרס:', err.message);
    console.error('📋 Error stack:', err.stack);
    
    if (err.response) {
      console.error('🔍 Response status:', err.response.status);
      console.error('🔍 Response data:', JSON.stringify(err.response.data, null, 2));
      console.error('🔍 Response headers:', err.response.headers);
    } else if (err.request) {
      console.error('🔍 Request made but no response received');
      console.error('🔍 Request config:', err.config);
    } else {
      console.error('🔍 Error setting up request:', err.message);
    }
    
    res.status(500).json({ 
      error: err.message,
      details: err.response?.data || err.message || 'No additional details',
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
});

module.exports = router;
