import axios from 'axios';

const API_BASE = 'http://localhost:5000';

/**
 * Scrape a single URL
 * @param {Object} params - Scraping parameters
 * @param {string} params.url - URL to scrape
 * @param {string} params.method - 'static', 'dynamic', or 'auto' (default: 'auto')
 * @param {Object} params.selectors - CSS selectors to extract data
 * @param {Object} params.options - Additional scraping options
 * @returns {Promise<Object>} Scraped data
 */
export async function scrapeUrl({ url, method = 'auto', selectors = {}, options = {} }) {
  try {
    console.log('🔍 Scraping URL:', { url, method });
    
    const response = await axios.post(`${API_BASE}/api/scraping/scrape`, {
      url,
      method,
      selectors,
      options
    }, {
      timeout: 60000 // 60 seconds for scraping
    });

    console.log('✅ Scraping response:', {
      status: response.status,
      method: response.data?.method
    });

    return response.data || { success: false, data: null };
  } catch (err) {
    console.error('❌ Error scraping URL:', err);
    throw new Error(err.response?.data?.error || err.message || 'Failed to scrape URL');
  }
}

/**
 * Scrape multiple URLs in parallel
 * @param {Object} params - Scraping parameters
 * @param {Array<string>} params.urls - URLs to scrape
 * @param {string} params.method - 'static', 'dynamic', or 'auto' (default: 'auto')
 * @param {Object} params.selectors - CSS selectors to extract data
 * @param {Object} params.options - Additional scraping options
 * @returns {Promise<Object>} Results for all URLs
 */
export async function scrapeMultipleUrls({ urls, method = 'auto', selectors = {}, options = {} }) {
  try {
    console.log('🔍 Scraping multiple URLs:', { count: urls.length, method });
    
    const response = await axios.post(`${API_BASE}/api/scraping/scrape-multiple`, {
      urls,
      method,
      selectors,
      options
    }, {
      timeout: 120000 // 2 minutes for multiple URLs
    });

    console.log('✅ Multiple scraping response:', {
      status: response.status,
      successful: response.data?.successful,
      failed: response.data?.failed
    });

    return response.data || { success: false, results: [] };
  } catch (err) {
    console.error('❌ Error scraping multiple URLs:', err);
    throw new Error(err.response?.data?.error || err.message || 'Failed to scrape URLs');
  }
}

/**
 * Test scraping service
 * @returns {Promise<Object>} Test result
 */
export async function testScrapingService() {
  try {
    const response = await axios.get(`${API_BASE}/api/scraping/test`, {
      timeout: 30000
    });

    return response.data || { success: false };
  } catch (err) {
    console.error('❌ Error testing scraping service:', err);
    throw new Error(err.response?.data?.error || err.message || 'Failed to test scraping service');
  }
}
