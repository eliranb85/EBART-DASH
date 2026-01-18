const axios = require('axios');

const TOKEN = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJodHRwczovL2ViYXJ0b2NwLmNvbSIsImlhdCI6MTc0NzYyODg5MywibmJmIjoxNzQ3NjI4ODkzLCJleHAiOjE3NDgyMzM2OTMsImRhdGEiOnsidXNlciI6eyJpZCI6IjIifX19.Nwhe-9xQNNdEm6NkUeiJW3aylY87-JvIWpW1cX1CLTU';
const WP_CATEGORIES_URL = 'https://ebartocp.com/wp-json/wp/v2/categories';

async function getCategories() {
  try {
    const response = await axios.get(WP_CATEGORIES_URL, {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
      },
      params: {
        per_page: 100,
      },
    });

    const categories = response.data;

    console.log('📂 קטגוריות קיימות:');
    categories.forEach((cat) => {
      console.log(`📁 ${cat.name} | ID: ${cat.id}`);
    });
  } catch (error) {
    console.error('❌ שגיאה בשליפת קטגוריות:', error.response?.data || error.message);
  }
}

getCategories();
