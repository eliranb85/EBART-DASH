/**
 * Cleveland Museum of Art API provider
 * Free, no API key required, Creative Commons Zero
 * 64,000+ artworks, 37,000+ images
 */

const axios = require('axios');
const { retryWithBackoff } = require('../utils/retryHelper');
const { circuitBreakers } = require('../utils/circuitBreaker');
const cache = require('../utils/cache');

const CLEVELAND_API_BASE = 'https://openaccess-api.clevelandart.org/api';

/**
 * Search artworks in Cleveland Museum collection
 * @param {Object} params - Search parameters
 * @param {string} params.q - Search query (title, artist, etc.)
 * @param {number} params.limit - Maximum results (default: 10)
 * @returns {Promise<Array>} Array of artwork objects
 */
async function searchArtworks(params = {}) {
  const { q, limit = 10 } = params;
  
  if (!q) {
    return [];
  }

  // Check cache first
  const cacheKey = cache.generateKey('cleveland_museum', q, limit);
  const cached = cache.get(cacheKey);
  if (cached) {
    console.log('✅ Returning cached Cleveland Museum results');
    return cached.value || [];
  }

  const breaker = circuitBreakers.clevelandMuseum || circuitBreakers.metMuseum; // Reuse existing
  if (!breaker.canAttempt()) {
    console.log('🔴 Cleveland Museum API circuit breaker is open');
    return [];
  }

  try {
    const response = await retryWithBackoff(async () => {
      return await axios.get(`${CLEVELAND_API_BASE}/artworks`, {
        params: {
          q: q,
          limit: Math.min(limit, 100), // Max 100
          has_image: 1 // Only artworks with images
        },
        timeout: 15000
      });
    }, {
      maxRetries: 2,
      baseDelay: 500,
      maxDelay: 5000
    });

    if (breaker.recordSuccess) breaker.recordSuccess();

    const artworks = response.data.data || [];
    
    // Transform to our format
    const formattedArtworks = artworks.map(artwork => ({
      id: artwork.id,
      title: artwork.title,
      artist: artwork.creators?.[0]?.description || 'Unknown',
      date: artwork.creation_date,
      medium: artwork.type,
      culture: artwork.culture?.[0] || null,
      department: artwork.department,
      dimensions: artwork.measurements || null,
      description: artwork.wall_description || artwork.description || null,
      imageUrl: artwork.images?.web?.url || artwork.images?.print?.url || null,
      imageThumbnailUrl: artwork.images?.web?.url || null,
      collectionUrl: artwork.url || null,
      apiLink: `${CLEVELAND_API_BASE}/artworks/${artwork.id}`
    }));

    // Cache the results
    cache.set(cacheKey, formattedArtworks, 24 * 60 * 60 * 1000); // 24 hours

    return formattedArtworks;

  } catch (error) {
    if (breaker.recordFailure) breaker.recordFailure();
    console.error('❌ Error searching Cleveland Museum:', error.message);
    return [];
  }
}

/**
 * Get detailed artwork information
 * @param {number} artworkId - Cleveland Museum artwork ID
 * @returns {Promise<Object|null>} Artwork details
 */
async function getArtworkDetails(artworkId) {
  try {
    const response = await axios.get(`${CLEVELAND_API_BASE}/artworks/${artworkId}`, {
      timeout: 10000
    });

    const artwork = response.data.data;
    
    return {
      id: artwork.id,
      title: artwork.title,
      artist: artwork.creators?.[0]?.description || 'Unknown',
      date: artwork.creation_date,
      medium: artwork.type,
      culture: artwork.culture?.[0] || null,
      department: artwork.department,
      dimensions: artwork.measurements,
      description: artwork.wall_description || artwork.description,
      imageUrl: artwork.images?.web?.url || artwork.images?.print?.url,
      imageThumbnailUrl: artwork.images?.web?.url,
      collectionUrl: artwork.url,
      apiLink: `${CLEVELAND_API_BASE}/artworks/${artworkId}`
    };
  } catch (error) {
    console.error(`❌ Error fetching Cleveland Museum artwork ${artworkId}:`, error.message);
    return null;
  }
}

module.exports = {
  searchArtworks,
  getArtworkDetails,
  providerName: 'Cleveland Museum of Art'
};
