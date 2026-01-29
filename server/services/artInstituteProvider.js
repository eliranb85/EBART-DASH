/**
 * Art Institute of Chicago API provider
 * Free/open API for museum artworks
 */

const axios = require('axios');
const { retryWithBackoff } = require('../utils/retryHelper');
const { circuitBreakers } = require('../utils/circuitBreaker');

const AIC_API_BASE = 'https://api.artic.edu/api/v1';

/**
 * Search artworks in Art Institute of Chicago collection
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

  const breaker = circuitBreakers.artInstitute;
  if (!breaker.canAttempt()) {
    console.log('🔴 Art Institute API circuit breaker is open');
    return [];
  }

  try {
    const response = await retryWithBackoff(async () => {
      return await axios.get(`${AIC_API_BASE}/artworks/search`, {
        params: {
          q: q,
          limit: limit,
          fields: 'id,title,artist_title,date_display,medium_display,dimensions,image_id,thumbnail'
        },
        timeout: 15000
      });
    }, {
      maxRetries: 2,
      baseDelay: 500,
      maxDelay: 5000
    });

    breaker.recordSuccess();

    const artworks = response.data.data || [];
    
    return artworks.map(artwork => ({
      id: artwork.id,
      title: artwork.title,
      artist: artwork.artist_title || 'Unknown',
      date: artwork.date_display,
      medium: artwork.medium_display,
      dimensions: artwork.dimensions,
      imageUrl: artwork.image_id 
        ? `https://www.artic.edu/iiif/2/${artwork.image_id}/full/843,/0/default.jpg`
        : null,
      thumbnailUrl: artwork.thumbnail?.url || null,
      apiLink: artwork.api_link
    }));

  } catch (error) {
    breaker.recordFailure();
    console.error('❌ Error searching Art Institute:', error.message);
    return [];
  }
}

/**
 * Get detailed artwork information
 * @param {number} artworkId - Art Institute artwork ID
 * @returns {Promise<Object|null>} Artwork details
 */
async function getArtworkDetails(artworkId) {
  try {
    const response = await axios.get(`${AIC_API_BASE}/artworks/${artworkId}`, {
      params: {
        fields: 'id,title,artist_title,date_display,medium_display,dimensions,image_id,thumbnail,description,exhibition_history,publication_history'
      },
      timeout: 10000
    });

    const artwork = response.data.data;
    
    return {
      id: artwork.id,
      title: artwork.title,
      artist: artwork.artist_title || 'Unknown',
      date: artwork.date_display,
      medium: artwork.medium_display,
      dimensions: artwork.dimensions,
      description: artwork.description,
      imageUrl: artwork.image_id 
        ? `https://www.artic.edu/iiif/2/${artwork.image_id}/full/843,/0/default.jpg`
        : null,
      thumbnailUrl: artwork.thumbnail?.url || null,
      apiLink: artwork.api_link
    };
  } catch (error) {
    console.error(`❌ Error fetching Art Institute artwork ${artworkId}:`, error.message);
    return null;
  }
}

module.exports = {
  searchArtworks,
  getArtworkDetails,
  providerName: 'Art Institute of Chicago'
};
