/**
 * Web Scraping Service
 * Supports both static (Cheerio) and dynamic (Puppeteer) scraping
 */

const axios = require('axios');
const cheerio = require('cheerio');
const puppeteer = require('puppeteer');
const { retryWithBackoff } = require('../utils/retryHelper');
const { circuitBreakers } = require('../utils/circuitBreaker');
const cache = require('../utils/cache');

/**
 * Scrape static HTML page using Cheerio
 * Fast and lightweight - best for static content
 * @param {string} url - URL to scrape
 * @param {Object} options - Scraping options
 * @param {Object} options.selectors - CSS selectors to extract data
 * @param {boolean} options.cache - Whether to cache results (default: true)
 * @param {number} options.cacheTTL - Cache TTL in milliseconds (default: 1 hour)
 * @returns {Promise<Object>} Scraped data
 */
async function scrapeStatic(url, options = {}) {
  const { selectors = {}, cache: useCache = true, cacheTTL = 60 * 60 * 1000 } = options;

  // Check cache
  if (useCache) {
    const cacheKey = cache.generateKey('scrape_static', url, JSON.stringify(selectors));
    const cached = cache.get(cacheKey);
    if (cached) {
      console.log('✅ Returning cached scraped data');
      return cached.value;
    }
  }

  try {
    const response = await retryWithBackoff(async () => {
      return await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1'
        },
        timeout: 30000
      });
    }, {
      maxRetries: 2,
      baseDelay: 1000,
      maxDelay: 5000
    });

    const $ = cheerio.load(response.data);
    const result = {};

    // Extract data based on selectors
    for (const [key, selector] of Object.entries(selectors)) {
      if (typeof selector === 'string') {
        // Simple selector
        const elements = $(selector);
        if (elements.length > 1) {
          result[key] = elements.map((i, el) => $(el).text().trim()).get();
        } else {
          result[key] = elements.text().trim();
        }
      } else if (typeof selector === 'object' && selector.selector) {
        // Advanced selector with options
        const elements = $(selector.selector);
        if (selector.attr) {
          result[key] = elements.map((i, el) => $(el).attr(selector.attr)).get();
        } else if (selector.html) {
          result[key] = elements.map((i, el) => $(el).html()).get();
        } else {
          result[key] = elements.map((i, el) => $(el).text().trim()).get();
        }
      }
    }

    // Cache result
    if (useCache) {
      const cacheKey = cache.generateKey('scrape_static', url, JSON.stringify(selectors));
      cache.set(cacheKey, result, cacheTTL);
    }

    return result;

  } catch (error) {
    console.error('❌ Error scraping static page:', error.message);
    throw new Error(`Failed to scrape ${url}: ${error.message}`);
  }
}

/**
 * Scrape dynamic page using Puppeteer
 * Handles JavaScript rendering, SPAs, and dynamic content
 * @param {string} url - URL to scrape
 * @param {Object} options - Scraping options
 * @param {Object} options.selectors - CSS selectors to extract data
 * @param {number} options.waitFor - Time to wait for page load (ms, default: 2000)
 * @param {string} options.waitForSelector - Wait for specific selector before scraping
 * @param {boolean} options.headless - Run in headless mode (default: true)
 * @param {boolean} options.cache - Whether to cache results (default: true)
 * @param {number} options.cacheTTL - Cache TTL in milliseconds (default: 1 hour)
 * @returns {Promise<Object>} Scraped data
 */
async function scrapeDynamic(url, options = {}) {
  const {
    selectors = {},
    waitFor = 2000,
    waitForSelector = null,
    headless = true,
    cache: useCache = true,
    cacheTTL = 60 * 60 * 1000
  } = options;

  // Check cache
  if (useCache) {
    const cacheKey = cache.generateKey('scrape_dynamic', url, JSON.stringify(selectors));
    const cached = cache.get(cacheKey);
    if (cached) {
      console.log('✅ Returning cached scraped data');
      return cached.value;
    }
  }

  let browser = null;
  try {
    browser = await puppeteer.launch({
      headless: headless ? 'new' : false,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu'
      ]
    });

    const page = await browser.newPage();
    
    // Set viewport
    await page.setViewport({ width: 1920, height: 1080 });
    
    // Set user agent
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    // Navigate to page
    await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: 30000
    });

    // Wait for specific selector if provided
    if (waitForSelector) {
      await page.waitForSelector(waitForSelector, { timeout: 10000 });
    } else {
      // Wait for specified time
      await page.waitForTimeout(waitFor);

    }

    const result = {};

    // Extract data based on selectors
    for (const [key, selector] of Object.entries(selectors)) {
      try {
        if (typeof selector === 'string') {
          // Simple selector
          const elements = await page.$$(selector);
          if (elements.length > 1) {
            result[key] = await Promise.all(
              elements.map(async (el) => {
                const text = await page.evaluate((e) => e.textContent, el);
                return text.trim();
              })
            );
          } else if (elements.length === 1) {
            const text = await page.evaluate((e) => e.textContent, elements[0]);
            result[key] = text.trim();
          } else {
            result[key] = null;
          }
        } else if (typeof selector === 'object' && selector.selector) {
          // Advanced selector with options
          const elements = await page.$$(selector.selector);
          if (selector.attr) {
            result[key] = await Promise.all(
              elements.map(async (el) => {
                const attr = await page.evaluate((e, attr) => e.getAttribute(attr), el, selector.attr);
                return attr;
              })
            );
          } else if (selector.html) {
            result[key] = await Promise.all(
              elements.map(async (el) => {
                const html = await page.evaluate((e) => e.innerHTML, el);
                return html;
              })
            );
          } else {
            result[key] = await Promise.all(
              elements.map(async (el) => {
                const text = await page.evaluate((e) => e.textContent, el);
                return text.trim();
              })
            );
          }
        }
      } catch (err) {
        console.warn(`⚠️ Failed to extract ${key}:`, err.message);
        result[key] = null;
      }
    }

    // Cache result
    if (useCache) {
      const cacheKey = cache.generateKey('scrape_dynamic', url, JSON.stringify(selectors));
      cache.set(cacheKey, result, cacheTTL);
    }

    return result;

  } catch (error) {
    console.error('❌ Error scraping dynamic page:', error.message);
    throw new Error(`Failed to scrape ${url}: ${error.message}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

/**
 * Auto-detect and scrape (tries static first, falls back to dynamic)
 * @param {string} url - URL to scrape
 * @param {Object} options - Scraping options
 * @returns {Promise<Object>} Scraped data
 */
async function scrapeAuto(url, options = {}) {
  try {
    // Try static first (faster)
    console.log('🔍 Attempting static scrape...');
    return await scrapeStatic(url, options);
  } catch (error) {
    console.log('⚠️ Static scrape failed, trying dynamic...');
    // Fall back to dynamic
    return await scrapeDynamic(url, options);
  }
}

/**
 * Scrape multiple URLs in parallel
 * @param {Array<string>} urls - URLs to scrape
 * @param {Object} options - Scraping options
 * @param {string} options.method - 'static', 'dynamic', or 'auto' (default: 'auto')
 * @returns {Promise<Array>} Array of scraped data
 */
async function scrapeMultiple(urls, options = {}) {
  const { method = 'auto' } = options;
  
  const scrapeFunction = method === 'static' 
    ? scrapeStatic 
    : method === 'dynamic' 
    ? scrapeDynamic 
    : scrapeAuto;

  const results = await Promise.allSettled(
    urls.map(url => scrapeFunction(url, options))
  );

  return results.map((result, index) => ({
    url: urls[index],
    success: result.status === 'fulfilled',
    data: result.status === 'fulfilled' ? result.value : null,
    error: result.status === 'rejected' ? result.reason.message : null
  }));
}

module.exports = {
  scrapeStatic,
  scrapeDynamic,
  scrapeAuto,
  scrapeMultiple
};
