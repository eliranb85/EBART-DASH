const axios = require('axios');

// הגדר כאן את הטוקן שקיבלת מהקריאה הקודמת
const TOKEN = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJodHRwczovL2ViYXJ0b2NwLmNvbSIsImlhdCI6MTc0NzYyODg5MywibmJmIjoxNzQ3NjI4ODkzLCJleHAiOjE3NDgyMzM2OTMsImRhdGEiOnsidXNlciI6eyJpZCI6IjIifX19.Nwhe-9xQNNdEm6NkUeiJW3aylY87-JvIWpW1cX1CLTU';
const WP_API_URL = 'https://ebartocp.com/wp-json/wp/v2/gallery_artwork'; // שנה אם אתה משתמש ב-CPT

async function getArtworks() {
  try {
    const response = await axios.get(WP_API_URL, {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
      },
      params: {
        per_page: 100, 
        categories: 123, 
      },
    });

    const artworks = response.data;
    console.log('🎨 Artworks:');
    artworks.forEach((artwork) => {
      console.log(`🖼️ ${artwork.title.rendered} | ID: ${artwork.id}`);
    });
  } catch (error) {
    console.error('❌ Error', error.response?.data || error.message);
  }
}

getArtworks();
