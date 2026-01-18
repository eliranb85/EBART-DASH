const axios = require('axios');

const WP_URL = 'https://ebartocp.com/wp-json/jwt-auth/v1/token';
const USERNAME = 'eliranb'; 
const PASSWORD = 'Orti346519!@#'; 

async function loginToWordPress() {
  try {
    const response = await axios.post(WP_URL, {
      username: USERNAME,
      password: PASSWORD,
    });

    const token = response.data.token;
    console.log('✅ Token:', token);

    return token;
  } catch (error) {
    console.error('❌ Login failed:', error.response?.data || error.message);
  }
}

loginToWordPress();
