require('dotenv').config();
const connectDB = require('./config/db');
const syncArtworks = require('./controllers/syncController');

const JWT_TOKEN = process.env.WP_JWT_TOKEN || process.env.JWT_TOKEN;

(async () => {
  await connectDB();
  await syncArtworks(JWT_TOKEN);
})();
