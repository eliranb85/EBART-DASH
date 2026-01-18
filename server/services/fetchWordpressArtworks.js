const axios = require('axios');

// שימוש ב-custom REST API endpoint מהתוסף
const WP_API_BASE = 'https://ebartocp.com/wp-json/gallery-artwork/v1/artworks';
const PER_PAGE = 100;

async function fetchArtworks(token) {
  try {
    let allArtworks = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      // שימוש ב-custom REST API endpoint שמחזיר את כל השדות
      // הפרמטרים per_page ו-page נתמכים ב-endpoint המותאם
      let url = `${WP_API_BASE}?per_page=${PER_PAGE}&page=${page}`;
      
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      // ה-custom endpoint מחזיר אובייקט עם success, data, total
      let artworks;
      if (response.data && response.data.success && Array.isArray(response.data.data)) {
        artworks = response.data.data;
        // עדכון totalPages מהתגובה
        const total = response.data.total || artworks.length;
        const calculatedTotalPages = Math.ceil(total / PER_PAGE);
        if (page === 1) {
          console.log(`📊 Total artworks available: ${total}`);
        }
      } else if (Array.isArray(response.data)) {
        // fallback - אם התגובה היא array ישיר
        artworks = response.data;
      } else {
        console.error('⚠️ Unexpected response format from WordPress:', response.data);
        hasMore = false;
        break;
      }
      
      // בדיקה אם התגובה תקינה
      if (!Array.isArray(artworks)) {
        console.error('⚠️ Unexpected response format from WordPress:', artworks);
        hasMore = false;
        break;
      }
      
      // הדפסת דוגמה של אובייקט מהתגובה (רק בדף הראשון)
      if (page === 1 && artworks.length > 0) {
        console.log('\n📦 ===== WordPress Response Structure =====');
        console.log('📊 Total items in response:', artworks.length);
        console.log('\n🔍 Sample Artwork Object (first item) - FULL RESPONSE:');
        console.log(JSON.stringify(artworks[0], null, 2));
        
        // הדפסה נוספת של כל המפתחות ברמה העליונה
        console.log('\n📋 Top-level keys in artwork object:');
        console.log(Object.keys(artworks[0]));
        
        // הדפסה מפורטת של meta
        if (artworks[0].meta) {
          console.log('\n📋 All META keys and values (COMPLETE LIST):');
          const metaKeys = Object.keys(artworks[0].meta);
          console.log(`Total meta keys: ${metaKeys.length}`);
          console.log('Meta keys list:', metaKeys.join(', '));
          console.log('\nDetailed values:');
          metaKeys.forEach(key => {
            const value = artworks[0].meta[key];
            const displayValue = typeof value === 'string' && value.length > 100 
              ? value.substring(0, 100) + '...' 
              : (typeof value === 'object' ? JSON.stringify(value) : value);
            console.log(`  ${key}: ${displayValue} (type: ${typeof value})`);
          });
          
          // בדיקה ספציפית - האם יש שדות שמכילים "price" או "ils"
          const priceKeys = metaKeys.filter(k => k.toLowerCase().includes('price'));
          const ilsKeys = metaKeys.filter(k => k.toLowerCase().includes('ils'));
          console.log('\n🔍 Keys containing "price":', priceKeys.length > 0 ? priceKeys.join(', ') : 'NONE');
          console.log('🔍 Keys containing "ils":', ilsKeys.length > 0 ? ilsKeys.join(', ') : 'NONE');
          
          if (priceKeys.length > 0) {
            console.log('\n📊 Price-related fields values:');
            priceKeys.forEach(key => {
              console.log(`  ${key}: ${artworks[0].meta[key]} (${typeof artworks[0].meta[key]})`);
            });
          }
        } else {
          console.log('\n⚠️ WARNING: meta object is missing or empty!');
        }
        
        // הדפסה מפורטת של acf
        if (artworks[0].acf) {
          console.log('\n📋 All ACF keys and values:');
          Object.keys(artworks[0].acf).forEach(key => {
            const value = artworks[0].acf[key];
            const displayValue = typeof value === 'string' && value.length > 100 
              ? value.substring(0, 100) + '...' 
              : (typeof value === 'object' ? JSON.stringify(value) : value);
            console.log(`  ${key}: ${displayValue} (type: ${typeof value})`);
          });
        }
        console.log('\n📋 Available fields in artwork object:');
        console.log('  - id:', artworks[0].id);
        console.log('  - title:', artworks[0].title);
        console.log('  - excerpt:', typeof artworks[0].excerpt);
        console.log('  - slug:', artworks[0].slug);
        console.log('  - status:', artworks[0].status);
        console.log('  - date:', artworks[0].date);
        console.log('  - meta:', Object.keys(artworks[0].meta || {}));
        if (artworks[0].meta) {
          console.log('    - All meta keys:', Object.keys(artworks[0].meta));
          console.log('    - Sample meta values:', Object.entries(artworks[0].meta).slice(0, 10).map(([k, v]) => `${k}: ${v}`).join(', '));
        }
        console.log('  - acf:', artworks[0].acf ? Object.keys(artworks[0].acf) : 'missing');
        if (artworks[0].acf) {
          console.log('    - ACF keys:', Object.keys(artworks[0].acf));
        }
        console.log('  - _embedded:', Object.keys(artworks[0]._embedded || {}));
        if (artworks[0]._embedded) {
          console.log('    - wp:featuredmedia:', artworks[0]._embedded['wp:featuredmedia'] ? 'exists' : 'missing');
          console.log('    - wp:term:', artworks[0]._embedded['wp:term'] ? 'exists' : 'missing');
        }
        console.log('  - Other fields:', Object.keys(artworks[0]).filter(k => !['id', 'title', 'excerpt', 'slug', 'status', 'date', 'meta', 'acf', '_embedded'].includes(k)));
        console.log('==========================================\n');
      }
      
      allArtworks = allArtworks.concat(artworks);

      // בדיקה אם יש עוד דפים
      // אם יש total בתגובה, נשתמש בו
      let totalPages = 1;
      if (response.data && response.data.total) {
        totalPages = Math.ceil(response.data.total / PER_PAGE);
      } else {
        totalPages = parseInt(response.headers['x-wp-totalpages'] || '1', 10);
      }
      
      hasMore = page < totalPages && artworks.length === PER_PAGE;
      page++;

      console.log(`📥 Fetched page ${page - 1}/${totalPages} (${artworks.length} artworks)`);
    }

    console.log(`✅ Total artworks fetched: ${allArtworks.length}`);
    return allArtworks;
  } catch (error) {
    console.error('❌ Error fetching artworks from WordPress:', error.response?.data || error.message);
    if (error.response?.status === 401 || error.response?.status === 403) {
      console.error('⚠️ Authentication failed. Please check your JWT token.');
      if (error.response?.data?.code === 'jwt_auth_bad_config') {
        console.error('⚠️ JWT is not configured properly in WordPress. Please contact the admin.');
        console.error('💡 Tip: You may need to generate a new token using jwtLogin.js');
      }
    }
    throw error; // זורק את השגיאה כדי שהקוד הקורא יוכל לטפל בה
  }
}

module.exports = fetchArtworks;
