/**
 * Metropolitan Museum of Art Collection API provider
 * Free/open API for museum artworks
 */

const axios = require('axios');
const { retryWithBackoff } = require('../utils/retryHelper');
const { circuitBreakers } = require('../utils/circuitBreaker');

const MET_API_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1';

/**
 * Search artworks in Met Museum collection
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

  const breaker = circuitBreakers.metMuseum;
  if (!breaker.canAttempt()) {
    console.log('🔴 Met Museum API circuit breaker is open');
    return [];
  }

  try {
    const response = await retryWithBackoff(async () => {
      return await axios.get(`${MET_API_BASE}/search`, {
        params: {
          q: q,
          hasImages: true // Only artworks with images
        },
        timeout: 15000
      });
    }, {
      maxRetries: 2,
      baseDelay: 500,
      maxDelay: 5000
    });

    breaker.recordSuccess();

    const objectIDs = response.data.objectIDs || [];
    const limitedIDs = objectIDs.slice(0, limit);

    // Fetch detailed information for each object
    const artworkPromises = limitedIDs.map(id => getArtworkDetails(id));
    const artworks = await Promise.allSettled(artworkPromises);
    
    return artworks
      .filter(result => result.status === 'fulfilled' && result.value)
      .map(result => result.value);

  } catch (error) {
    breaker.recordFailure();
    console.error('❌ Error searching Met Museum:', error.message);
    return [];
  }
}

/**
 * Get detailed artwork information
 * @param {number} objectId - Met Museum object ID
 * @returns {Promise<Object|null>} Artwork details
 */
async function getArtworkDetails(objectId) {
  try {
    const response = await axios.get(`${MET_API_BASE}/objects/${objectId}`, {
      timeout: 10000
    });

    const artwork = response.data;
    
    // Only return if has image
    if (!artwork.primaryImage) {
      return null;
    }

    return {
      id: artwork.objectID,
      title: artwork.title,
      artist: artwork.artistDisplayName || 'Unknown',
      date: artwork.objectDate,
      medium: artwork.medium,
      dimensions: artwork.dimensions,
      department: artwork.department,
      culture: artwork.culture,
      period: artwork.period,
      dynasty: artwork.dynasty,
      imageUrl: artwork.primaryImage,
      imageSmallUrl: artwork.primaryImageSmall,
      objectUrl: artwork.objectURL,
      metadataDate: artwork.metadataDate
    };
  } catch (error) {
    console.error(`❌ Error fetching Met Museum object ${objectId}:`, error.message);
    return null;
  }
}

module.exports = {
  searchArtworks,
  getArtworkDetails,
  providerName: 'Metropolitan Museum of Art'
};
