const axios = require('axios');

const WP_URL = 'https://ebartocp.com/wp-json/jwt-auth/v1/token';

/**
 * מקבל JWT token מ-WordPress באמצעות שם משתמש וסיסמה
 * @param {string} username - שם משתמש WordPress
 * @param {string} password - סיסמה WordPress
 * @returns {Promise<string>} JWT token
 */
async function getJWTToken(username, password) {
  try {
    if (!username || !password) {
      throw new Error('Username or password is missing');
    }

    console.log('🔄 Attempting to get JWT token from:', WP_URL);
    console.log('📝 Username:', username);
    
    const response = await axios.post(WP_URL, {
      username,
      password,
    }, {
      timeout: 10000,
      validateStatus: function (status) {
        return status < 500; // לא לזרוק שגיאה על 4xx
      },
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (response.status === 200 && response.data && response.data.token) {
      console.log('✅ JWT Token obtained successfully');
      return response.data.token;
    } else if (response.status === 403 || response.status === 401) {
      const errorMsg = response.data?.message || response.data?.error || 'Authentication failed';
      console.error('❌ Authentication failed:', errorMsg);
      console.error('📋 Response data:', response.data);
      throw new Error(`Authentication failed: ${errorMsg}`);
    } else {
      console.error('❌ Unexpected response:', response.status, response.data);
      throw new Error(`Token not found in response. Status: ${response.status}`);
    }
  } catch (error) {
    if (error.response) {
      console.error('❌ Failed to get JWT token - Response:', error.response.status, error.response.data);
      if (error.response.status === 403) {
        throw new Error('WordPress authentication failed. Please check WP_USERNAME and WP_PASSWORD in .env file.');
      }
      if (error.response.status === 401) {
        throw new Error('Invalid credentials. Please check WP_USERNAME and WP_PASSWORD in .env file.');
      }
    } else if (error.request) {
      console.error('❌ Failed to get JWT token - No response received:', error.message);
      throw new Error(`Network error: ${error.message}`);
    } else {
      console.error('❌ Failed to get JWT token:', error.message);
    }
    throw error;
  }
}

module.exports = getJWTToken;




