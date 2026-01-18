const axios = require('axios');

const WP_TYPES_URL = 'https://ebartocp.com/wp-json/wp/v2/types';

async function getPostTypes() {
  try {
    const response = await axios.get(WP_TYPES_URL);
    const types = response.data;

    console.log('📝 Custom Post Types קיימים באתר:');
    Object.entries(types).forEach(([key, val]) => {
      console.log(`🔸 ${key} — ${val.name}`);
    });
  } catch (error) {
    console.error('❌ שגיאה בשליפת סוגי פוסטים:', error.response?.data || error.message);
  }
}

getPostTypes();
