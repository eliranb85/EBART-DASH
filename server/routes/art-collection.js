const express = require('express');
const router = express.Router();
const axios = require('axios');
require('dotenv').config();
const { retryWithBackoff } = require('../utils/retryHelper');
const { circuitBreakers } = require('../utils/circuitBreaker');
const cache = require('../utils/cache');
const liveauctioneersProvider = require('../services/liveauctioneersProvider');

const ART_COLLECTION_API_BASE = 'https://partner-api.artcollection.io/api/v1';
const ART_COLLECTION_API_KEY = process.env.artCollectionApi;

// GET - Health check
router.get('/', (req, res) => {
  console.log('📥 GET /api/art-collection - Health check');
  res.json({
    status: 'ok',
    service: 'Art Collection API',
    apiKeySet: !!ART_COLLECTION_API_KEY,
    apiBase: ART_COLLECTION_API_BASE
  });
});

// GET - Search artworks by artist name
router.get('/search', async (req, res) => {
  try {
    const { artist, title, limit = 50 } = req.query;
    
    if (!ART_COLLECTION_API_KEY) {
      return res.status(500).json({ 
        error: 'Art Collection API key not configured',
        details: 'Please set artCollectionApi in your .env file'
      });
    }

    if (!artist && !title) {
      return res.status(400).json({ 
        error: 'At least one search parameter is required',
        details: 'Please provide either "artist" or "title" query parameter'
      });
    }

    console.log('🔍 Searching Art Collection API:', { artist, title, limit });

    // Build search parameters
    const params = {
      limit: parseInt(limit)
    };
    
    if (artist) params.artist = artist;
    if (title) params.title = title;

    const response = await axios.get(`${ART_COLLECTION_API_BASE}/artworks`, {
      params,
      headers: {
        'Authorization': `Bearer ${ART_COLLECTION_API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    console.log('✅ Art Collection API response:', {
      status: response.status,
      resultsCount: response.data?.data?.length || response.data?.length || 0
    });

    res.json({
      success: true,
      data: response.data?.data || response.data || [],
      count: response.data?.data?.length || response.data?.length || 0
    });
  } catch (err) {
    console.error('❌ Error searching Art Collection API:', err.message);
    console.error('❌ Error details:', {
      status: err.response?.status,
      statusText: err.response?.statusText,
      data: err.response?.data
    });

    if (err.response) {
      return res.status(err.response.status).json({
        error: err.response.data?.error || err.response.data?.message || 'API request failed',
        details: err.response.data
      });
    }

    res.status(500).json({
      error: err.message || 'Failed to search Art Collection API',
      details: 'Network error or API unavailable'
    });
  }
});

// GET - Get artwork by ID
router.get('/artwork/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!ART_COLLECTION_API_KEY) {
      return res.status(500).json({ 
        error: 'Art Collection API key not configured',
        details: 'Please set artCollectionApi in your .env file'
      });
    }

    console.log('🔍 Fetching artwork from Art Collection API:', id);

    const response = await axios.get(`${ART_COLLECTION_API_BASE}/artworks/${id}`, {
      headers: {
        'Authorization': `Bearer ${ART_COLLECTION_API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    console.log('✅ Art Collection API response:', {
      status: response.status
    });

    res.json({
      success: true,
      data: response.data?.data || response.data
    });
  } catch (err) {
    console.error('❌ Error fetching artwork from Art Collection API:', err.message);

    if (err.response) {
      return res.status(err.response.status).json({
        error: err.response.data?.error || err.response.data?.message || 'API request failed',
        details: err.response.data
      });
    }

    res.status(500).json({
      error: err.message || 'Failed to fetch artwork from Art Collection API',
      details: 'Network error or API unavailable'
    });
  }
});

// GET - Get list of popular artists with their IDs
router.get('/artists/popular', async (req, res) => {
  try {
    // List of popular artists with their IDs (you can expand this list)
    // These are example IDs - you'll need to replace them with actual IDs from the API
    const popularArtists = [
      { id: '1', name: 'Pablo Picasso', nationality: 'Spanish', birthYear: 1881, deathYear: 1973 },
      { id: '2', name: 'Vincent van Gogh', nationality: 'Dutch', birthYear: 1853, deathYear: 1890 },
      { id: '3', name: 'Claude Monet', nationality: 'French', birthYear: 1840, deathYear: 1926 },
      { id: '4', name: 'Leonardo da Vinci', nationality: 'Italian', birthYear: 1452, deathYear: 1519 },
      { id: '5', name: 'Salvador Dalí', nationality: 'Spanish', birthYear: 1904, deathYear: 1989 },
      { id: '6', name: 'Andy Warhol', nationality: 'American', birthYear: 1928, deathYear: 1987 },
      { id: '7', name: 'Jackson Pollock', nationality: 'American', birthYear: 1912, deathYear: 1956 },
      { id: '8', name: 'Henri Matisse', nationality: 'French', birthYear: 1869, deathYear: 1954 },
      { id: '9', name: 'Wassily Kandinsky', nationality: 'Russian', birthYear: 1866, deathYear: 1944 },
      { id: '10', name: 'Frida Kahlo', nationality: 'Mexican', birthYear: 1907, deathYear: 1954 },
      { id: '11', name: 'Edgar Degas', nationality: 'French', birthYear: 1834, deathYear: 1917 },
      { id: '12', name: 'Paul Cézanne', nationality: 'French', birthYear: 1839, deathYear: 1906 },
      { id: '13', name: 'Gustav Klimt', nationality: 'Austrian', birthYear: 1862, deathYear: 1918 },
      { id: '14', name: 'Marc Chagall', nationality: 'Russian-French', birthYear: 1887, deathYear: 1985 },
      { id: '15', name: 'Joan Miró', nationality: 'Spanish', birthYear: 1893, deathYear: 1983 }
    ];

    res.json({
      success: true,
      data: popularArtists,
      count: popularArtists.length,
      note: 'These are example artist IDs. Replace them with actual IDs from the Art Collection API.'
    });
  } catch (err) {
    console.error('❌ Error getting popular artists:', err.message);
    res.status(500).json({
      error: err.message || 'Failed to get popular artists',
      details: 'Network error or API unavailable'
    });
  }
});

// GET - Search artists by name (try alternative endpoints)
router.get('/artists/search', async (req, res) => {
  try {
    const { name, limit = 50 } = req.query;
    
    if (!ART_COLLECTION_API_KEY) {
      return res.status(500).json({ 
        error: 'Art Collection API key not configured',
        details: 'Please set artCollectionApi in your .env file'
      });
    }

    if (!name) {
      return res.status(400).json({ 
        error: 'Artist name is required',
        details: 'Please provide "name" query parameter'
      });
    }

    console.log('🔍 Searching artists in Art Collection API:', { name, limit });

    // Try alternative endpoints
    const possibleEndpoints = [
      { url: `${ART_COLLECTION_API_BASE}/artists/search`, params: { q: name, limit: parseInt(limit) } },
      { url: `${ART_COLLECTION_API_BASE}/search/artists`, params: { q: name, limit: parseInt(limit) } },
      { url: `${ART_COLLECTION_API_BASE}/artists`, params: { q: name, limit: parseInt(limit) } }
    ];

    let lastError = null;
    
    for (const endpoint of possibleEndpoints) {
      try {
        console.log(`🔍 Trying endpoint: ${endpoint.url} with params:`, endpoint.params);
        
        const response = await axios.get(endpoint.url, {
          params: endpoint.params,
          headers: {
            'Authorization': `Bearer ${ART_COLLECTION_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        });

        console.log('✅ Art Collection artists search response:', {
          status: response.status,
          resultsCount: response.data?.data?.length || response.data?.length || 0
        });

        const data = response.data?.data || response.data || [];
        
        return res.json({
          success: true,
          data: data,
          count: data.length
        });
      } catch (err) {
        console.log(`⚠️ Endpoint ${endpoint.url} failed:`, {
          status: err.response?.status,
          message: err.message
        });
        lastError = err;
        // Continue to next endpoint
      }
    }

    // If all endpoints failed, return error
    throw lastError || new Error('All endpoints failed');
  } catch (err) {
    console.error('❌ Error searching artists:', err.message);
    console.error('❌ Error details:', {
      status: err.response?.status,
      statusText: err.response?.statusText,
      data: err.response?.data
    });

    if (err.response) {
      return res.status(err.response.status).json({
        error: err.response.data?.error || err.response.data?.message || 'API request failed',
        details: err.response.data
      });
    }

    res.status(500).json({
      error: err.message || 'Failed to search artists',
      details: 'Network error or API unavailable. Try using the popular artists list instead.'
    });
  }
});

// Helper function to fetch auction records with retry, cache, and circuit breaker
async function fetchAuctionRecords(artistId, limit = 100) {
  const cacheKey = cache.generateKey('auction_records', artistId, limit);
  
  // Check cache first
  const cached = cache.get(cacheKey);
  if (cached) {
    console.log('✅ Returning cached auction records for artist:', artistId);
    return {
      ...cached,
      artistId
    };
  }
  
  // Check circuit breaker
  const breaker = circuitBreakers.artCollection;
  if (!breaker.canAttempt()) {
    const state = breaker.getState();
    console.log('🔴 Circuit breaker is OPEN, returning cached data if available');
    
    // Try to return cached data even if expired
    const expiredCache = cache.store.get(cacheKey);
    if (expiredCache) {
      const cacheAgeSeconds = Math.floor((Date.now() - expiredCache.createdAt) / 1000);
      return {
        value: expiredCache.value,
        fromCache: true,
        cacheAgeSeconds,
        lastUpdated: new Date(expiredCache.createdAt).toISOString(),
        artistId,
        warning: `Circuit breaker is open. Showing cached data (${Math.floor(cacheAgeSeconds / 3600)} hours old).`
      };
    }
    
    throw {
      code: 'CIRCUIT_BREAKER_OPEN',
      message: 'Art Collection API is unavailable. Circuit breaker is open.',
      state: state
    };
  }
  
  // Make API call with retry
  try {
    const response = await retryWithBackoff(async () => {
      const apiResponse = await axios.get(`${ART_COLLECTION_API_BASE}/artists/${artistId}/past_auction_records`, {
        params: { limit: parseInt(limit) },
        headers: {
          'Authorization': `Bearer ${ART_COLLECTION_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000,
        validateStatus: (status) => status < 500
      });
      
      // Check if response is HTML (error page)
      const contentType = apiResponse.headers['content-type'] || '';
      if (contentType.includes('text/html') || (typeof apiResponse.data === 'string' && apiResponse.data.includes('<!DOCTYPE html>'))) {
        throw { response: { status: 503 }, message: 'API returned HTML error page' };
      }
      
      if (apiResponse.status >= 400) {
        throw { response: apiResponse, message: apiResponse.data?.error || `HTTP ${apiResponse.status}` };
      }
      
      return apiResponse;
    }, {
      maxRetries: 3,
      baseDelay: 1000,
      maxDelay: 10000
    });
    
    // Success - record it and cache the result
    breaker.recordSuccess();
    
    const data = response.data?.data || 
                 response.data?.results || 
                 (Array.isArray(response.data) ? response.data : []) || 
                 [];
    
    // Cache the result
    cache.set(cacheKey, data, 24 * 60 * 60 * 1000); // 24 hours
    
    return {
      value: data,
      fromCache: false,
      cacheAgeSeconds: 0,
      lastUpdated: new Date().toISOString(),
      artistId,
      count: data.length
    };
    
  } catch (error) {
    // Record failure in circuit breaker
    breaker.recordFailure();
    
    // Try to return cached data even if expired
    const expiredCache = cache.store.get(cacheKey);
    if (expiredCache) {
      const cacheAgeSeconds = Math.floor((Date.now() - expiredCache.createdAt) / 1000);
      console.log('⚠️ API call failed, returning expired cache');
      return {
        value: expiredCache.value,
        fromCache: true,
        cacheAgeSeconds,
        lastUpdated: new Date(expiredCache.createdAt).toISOString(),
        artistId,
        warning: `API unavailable. Showing cached data (${Math.floor(cacheAgeSeconds / 3600)} hours old).`,
        error: error.message || 'API call failed'
      };
    }
    
    // No cache available, throw error
    throw {
      code: error.response?.status === 503 ? 'SERVICE_UNAVAILABLE' :
            error.response?.status === 429 ? 'RATE_LIMIT' :
            error.code === 'ETIMEDOUT' ? 'TIMEOUT' : 'API_ERROR',
      message: error.message || 'Failed to fetch auction records',
      status: error.response?.status,
      details: error.response?.data
    };
  }
}

// GET - Get auction results/prices by artist ID
// Alternative: Use visual-based pricing if auction APIs unavailable
router.get('/prices', async (req, res) => {
  try {
    const { artistId, artistName, limit = 100, imageUrl, base64Image, useVisualPricing = 'false' } = req.query;
    
    if (!artistId && !artistName && !imageUrl && !base64Image) {
      return res.status(400).json({ 
        error: 'Artist ID, name, or image is required',
        details: 'Please provide either "artistId", "artistName", or image data for visual-based pricing',
        suggestion: 'For visual-based pricing (when APIs unavailable), provide imageUrl or base64Image along with metadata'
      });
    }

    console.log('💰 Fetching past auction records:', { 
      artistId, 
      artistName,
      limit,
      hasImage: !!(imageUrl || base64Image),
      useVisualPricing
    });

    let result = null;
    let warnings = [];

    // Try Art Collection API first if we have API key and artistId
    if (ART_COLLECTION_API_KEY && artistId && useVisualPricing !== 'only') {
      try {
        result = await fetchAuctionRecords(artistId, limit);
        if (result.value && result.value.length > 0) {
          console.log('✅ Got results from Art Collection API');
        } else {
          warnings.push('Art Collection API returned no results');
        }
      } catch (error) {
        console.log('⚠️ Art Collection API failed:', error.message);
        warnings.push(`Art Collection API unavailable: ${error.message}`);
      }
    } else if (!ART_COLLECTION_API_KEY && artistId && useVisualPricing !== 'only') {
      warnings.push('Art Collection API key not configured - cannot search by artist ID');
    }

    // Alternative: Visual-based pricing (when auction APIs unavailable)
    if ((!result || !result.value || result.value.length === 0) && (imageUrl || base64Image) && (useVisualPricing === 'true' || useVisualPricing === 'only')) {
      try {
        console.log('🎨 Using visual-based pricing as alternative...');
        const visualPricingService = require('../services/visualPricingService');
        
        // Extract metadata from query if available
        const metadata = {
          title: req.query.title,
          year: req.query.year ? parseInt(req.query.year) : undefined,
          widthCm: req.query.widthCm ? parseFloat(req.query.widthCm) : undefined,
          heightCm: req.query.heightCm ? parseFloat(req.query.heightCm) : undefined,
          medium: req.query.medium
        };

        const visualEstimate = await visualPricingService.estimatePriceFromVisualAnalysis({
          imageUrl: imageUrl || undefined,
          base64Image: base64Image || undefined,
          metadata
        });

        // Convert to auction records format for consistency
        result = {
          value: [{
            title: metadata.title || 'Artwork',
            artist: artistName || 'Unknown Artist',
            year: metadata.year,
            medium: metadata.medium,
            dimensions: metadata.widthCm && metadata.heightCm 
              ? `${metadata.widthCm}x${metadata.heightCm} cm` 
              : null,
            estimatedPrice: visualEstimate.suggested.range[0],
            estimatedPriceMax: visualEstimate.suggested.range[1],
            currency: visualEstimate.suggested.currency,
            source: 'Visual Analysis',
            confidence: visualEstimate.suggested.confidence
          }],
          data: [{
            title: metadata.title || 'Artwork',
            artist: artistName || 'Unknown Artist',
            estimatedPrice: visualEstimate.suggested.range[0],
            estimatedPriceMax: visualEstimate.suggested.range[1]
          }],
          fromCache: false,
          cacheAgeSeconds: 0,
          lastUpdated: new Date().toISOString(),
          artistId: artistId || artistName,
          count: 1,
          source: 'Visual Analysis',
          pricingEstimate: visualEstimate.suggested,
          explainability: visualEstimate.explainability
        };

        console.log('✅ Visual-based pricing estimate completed');
        warnings.push('Using visual-based pricing (auction APIs unavailable)');
      } catch (error) {
        console.error('❌ Visual pricing failed:', error.message);
        warnings.push(`Visual pricing unavailable: ${error.message}`);
      }
    }

    // If we still have no results, return helpful error with alternative suggestions
    if (!result || !result.value || result.value.length === 0) {
      const suggestions = [
        'Try a different artist ID or name',
        'Verify the artist has auction records',
        'Add Art Collection API key to .env file for best results'
      ];
      
      if (!ART_COLLECTION_API_KEY) {
        suggestions.push('Get API key from https://partner.artcollection.io');
      }
      
      // Suggest visual-based pricing as alternative
      if (!imageUrl && !base64Image) {
        suggestions.push('Try visual-based pricing: provide imageUrl or base64Image with useVisualPricing=true');
        suggestions.push('Visual pricing works even without Artist ID - analyzes the artwork image directly');
      }
      
      return res.status(404).json({
        error: 'No auction records found',
        details: 'Could not find auction records from any available source',
        warnings: warnings,
        suggestions: suggestions,
        alternatives: {
          visualPricing: 'Use visual-based pricing by providing imageUrl or base64Image with useVisualPricing=true',
          aiPricing: 'Use AI-based pricing via /api/analyze-and-price endpoint (requires image)',
          paidServices: 'Consider Apify LiveAuctioneers scraper ($10 per 1,000 results) or AuctionsData for paid alternatives'
        },
        note: 'As of 2026, free public APIs for auction data are limited. Visual-based and AI-based pricing are available as alternatives.'
      });
    }

    // Add warnings if any
    if (warnings.length > 0) {
      result.warnings = warnings;
    }
    
    res.json({
      success: true,
      ...result,
      count: result.value?.length || result.count || 0
    });
  } catch (err) {
    console.error('❌ Error fetching past auction records:', err.message);
    console.error('❌ Full error details:', {
      status: err.response?.status,
      statusText: err.response?.statusText,
      url: err.config?.url,
      message: err.message
    });

    // Handle different error types
    if (err.response) {
      const status = err.response.status;
      const errorData = err.response.data || {};
      
      // Check if response is HTML (error page from Heroku/cloud provider)
      const isHtmlError = typeof errorData === 'string' && errorData.includes('<!DOCTYPE html>');
      
      if (status === 503 || isHtmlError) {
        return res.status(503).json({
          error: 'Art Collection API service is temporarily unavailable',
          details: 'The API server returned a 503 error or an error page. This usually means the service is down or overloaded.',
          suggestion: 'Please try again in a few minutes. If the problem persists, check the Art Collection API status.',
          attemptedUrl: err.config?.url
        });
      }
      
      if (status === 404) {
        return res.status(404).json({
          error: 'Endpoint not found or artist not found',
          details: errorData.error || errorData.message || 'The requested resource was not found.',
          attemptedUrl: err.config?.url,
          suggestion: 'Please verify the artist ID is correct. The endpoint should be: /artists/:id/past_auction_records'
        });
      }
      
      if (status === 401 || status === 403) {
        return res.status(status).json({
          error: 'Authentication failed',
          details: 'Invalid or missing API key. Please check your artCollectionApi key in the .env file.',
          attemptedUrl: err.config?.url
        });
      }
      
      // Other HTTP errors
      const errorMessage = errorData.error || errorData.message || `HTTP ${status}: ${err.response.statusText}`;
      return res.status(status).json({
        error: errorMessage,
        details: errorData,
        attemptedUrl: err.config?.url
      });
    }

    // Network or other errors
    const errorMessage = err.message || 'Failed to fetch past auction records';
    const isNetworkError = errorMessage.includes('Network Error') || 
                          errorMessage.includes('timeout') || 
                          errorMessage.includes('ECONNREFUSED');
    
    if (isNetworkError) {
      return res.status(503).json({
        error: 'Cannot connect to Art Collection API',
        details: 'The API server is not responding. This could be due to network issues or the server being down.',
        suggestion: 'Please check your internet connection and try again later.',
        attemptedUrl: err.config?.url
      });
    }

    res.status(500).json({
      error: errorMessage,
      details: 'An unexpected error occurred while fetching past auction records.',
      attemptedUrl: err.config?.url
    });
  }
});

// Export fetchAuctionRecords for use in other modules
module.exports = router;
module.exports.fetchAuctionRecords = fetchAuctionRecords;
