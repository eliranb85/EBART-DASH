/**
 * Web Scraping API Routes
 * Provides endpoints for web scraping functionality
 */

const express = require('express');
const router = express.Router();
const scrapingService = require('../services/scrapingService');

/**
 * POST /api/scraping/scrape
 * Scrape a single URL
 * Body: { url, method: 'static'|'dynamic'|'auto', selectors, options }
 */
router.post('/scrape', async (req, res) => {
  try {
    const { url, method = 'auto', selectors = {}, options = {} } = req.body;

    if (!url) {
      return res.status(400).json({
        error: 'URL is required',
        details: 'Please provide "url" in request body'
      });
    }

    // Validate URL
    try {
      new URL(url);
    } catch (e) {
      return res.status(400).json({
        error: 'Invalid URL',
        details: 'Please provide a valid URL'
      });
    }

    console.log(`🔍 Scraping ${url} using ${method} method`);

    let result;
    const scrapingOptions = { ...options, selectors };

    switch (method) {
      case 'static':
        result = await scrapingService.scrapeStatic(url, scrapingOptions);
        break;
      case 'dynamic':
        result = await scrapingService.scrapeDynamic(url, scrapingOptions);
        break;
      case 'auto':
      default:
        result = await scrapingService.scrapeAuto(url, scrapingOptions);
        break;
    }

    res.json({
      success: true,
      url,
      method: method === 'auto' ? (result._method || 'static') : method,
      data: result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Scraping error:', error);
    res.status(500).json({
      error: error.message || 'Failed to scrape URL',
      details: 'An unexpected error occurred'
    });
  }
});

/**
 * POST /api/scraping/scrape-multiple
 * Scrape multiple URLs in parallel
 * Body: { urls: [], method: 'static'|'dynamic'|'auto', selectors, options }
 */
router.post('/scrape-multiple', async (req, res) => {
  try {
    const { urls, method = 'auto', selectors = {}, options = {} } = req.body;

    if (!urls || !Array.isArray(urls) || urls.length === 0) {
      return res.status(400).json({
        error: 'URLs array is required',
        details: 'Please provide "urls" array in request body'
      });
    }

    // Validate URLs
    const invalidUrls = urls.filter(url => {
      try {
        new URL(url);
        return false;
      } catch {
        return true;
      }
    });

    if (invalidUrls.length > 0) {
      return res.status(400).json({
        error: 'Invalid URLs',
        details: `Invalid URLs: ${invalidUrls.join(', ')}`
      });
    }

    console.log(`🔍 Scraping ${urls.length} URLs using ${method} method`);

    const scrapingOptions = { ...options, selectors, method };
    const results = await scrapingService.scrapeMultiple(urls, scrapingOptions);

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.filter(r => !r.success).length;

    res.json({
      success: true,
      total: urls.length,
      successful: successCount,
      failed: failureCount,
      results,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Multiple scraping error:', error);
    res.status(500).json({
      error: error.message || 'Failed to scrape URLs',
      details: 'An unexpected error occurred'
    });
  }
});

/**
 * GET /api/scraping/test
 * Test endpoint to verify scraping service is working
 */
router.get('/test', async (req, res) => {
  try {
    // Test with a simple static page
    const testUrl = 'https://example.com';
    const testSelectors = {
      title: 'h1',
      paragraph: 'p'
    };

    const result = await scrapingService.scrapeStatic(testUrl, {
      selectors: testSelectors,
      cache: false
    });

    res.json({
      success: true,
      message: 'Scraping service is working',
      test: {
        url: testUrl,
        result
      }
    });

  } catch (error) {
    console.error('❌ Test scraping error:', error);
    res.status(500).json({
      error: error.message || 'Scraping service test failed',
      details: 'The scraping service may not be configured correctly'
    });
  }
});

module.exports = router;
