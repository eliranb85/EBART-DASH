import axios from 'axios';

const API_BASE = 'http://localhost:5000';

/**
 * Search artworks in Art Collection API
 * @param {Object} params - Search parameters
 * @param {string} params.artist - Artist name to search for
 * @param {string} params.title - Artwork title to search for
 * @param {number} params.limit - Maximum number of results (default: 50)
 * @returns {Promise<Array>} Array of artwork results
 */
export async function searchArtworks({ artist, title, limit = 50 }) {
  try {
    console.log('🔍 Searching Art Collection API:', { artist, title, limit });
    
    const params = {};
    if (artist) params.artist = artist;
    if (title) params.title = title;
    if (limit) params.limit = limit;

    const response = await axios.get(`${API_BASE}/api/art-collection/search`, {
      params,
      timeout: 30000
    });

    console.log('✅ Art Collection search response:', {
      status: response.status,
      count: response.data?.count || 0
    });

    return response.data?.data || [];
  } catch (err) {
    console.error('❌ Error searching Art Collection API:', err);
    throw new Error(err.response?.data?.error || err.message || 'Failed to search artworks');
  }
}

/**
 * Get popular artists list with IDs
 * @returns {Promise<Array>} Array of popular artists with their IDs
 */
export async function getPopularArtists() {
  try {
    console.log('📋 Fetching popular artists list');
    
    const response = await axios.get(`${API_BASE}/api/art-collection/artists/popular`, {
      timeout: 30000
    });

    console.log('✅ Popular artists response:', {
      status: response.status,
      count: response.data?.count || 0
    });

    return response.data?.data || [];
  } catch (err) {
    console.error('❌ Error fetching popular artists:', err);
    throw new Error(err.response?.data?.error || err.message || 'Failed to fetch popular artists');
  }
}

/**
 * Search artists by name in Art Collection API
 * @param {Object} params - Search parameters
 * @param {string} params.name - Artist name to search for
 * @param {number} params.limit - Maximum number of results (default: 50)
 * @returns {Promise<Array>} Array of artist results
 */
export async function searchArtists({ name, limit = 50 }) {
  try {
    console.log('🔍 Searching artists in Art Collection API:', { name, limit });
    
    const params = { name, limit };

    const response = await axios.get(`${API_BASE}/api/art-collection/artists/search`, {
      params,
      timeout: 30000
    });

    console.log('✅ Art Collection artists search response:', {
      status: response.status,
      count: response.data?.count || 0
    });

    return response.data?.data || [];
  } catch (err) {
    console.error('❌ Error searching artists:', err);
    throw new Error(err.response?.data?.error || err.message || 'Failed to search artists');
  }
}

/**
 * Get artwork prices (past auction records) from Art Collection API or Artsy API
 * @param {Object} params - Search parameters
 * @param {string} params.artistId - Artist ID (optional if artistName provided)
 * @param {string} params.artistName - Artist name (optional if artistId provided)
 * @param {number} params.limit - Maximum number of results (default: 100)
 * @returns {Promise<Object>} Object with data, artistId, and count
 */
export async function getArtworkPrices({ artistId, artistName, limit = 100 }) {
  try {
    if (!artistId && !artistName) {
      throw new Error('Artist ID or name is required');
    }

    console.log('💰 Fetching artwork prices:', { artistId, artistName, limit });
    
    const params = {};
    if (artistId) params.artistId = artistId;
    if (artistName) params.artistName = artistName;
    params.limit = limit;

    const response = await axios.get(`${API_BASE}/api/art-collection/prices`, {
      params,
      timeout: 30000
    });

    console.log('✅ Art Collection prices response:', {
      status: response.status,
      count: response.data?.count || 0,
      artistId: response.data?.artistId
    });

    // Return full response including cache info
    return {
      value: response.data?.data || response.data?.value || [],
      data: response.data?.data || response.data?.value || [], // Backward compatibility
      artistId: response.data?.artistId || artistId,
      count: response.data?.count || response.data?.value?.length || 0,
      fromCache: response.data?.fromCache || false,
      cacheAgeSeconds: response.data?.cacheAgeSeconds,
      lastUpdated: response.data?.lastUpdated,
      warning: response.data?.warning
    };
  } catch (err) {
    console.error('❌ Error fetching artwork prices:', err);
    const errorMessage = err.response?.data?.error || err.message || 'Failed to fetch artwork prices';
    const errorDetails = err.response?.data?.details || err.response?.data?.help || '';
    throw new Error(errorDetails ? `${errorMessage}\n${errorDetails}` : errorMessage);
  }
}

/**
 * Get artwork by ID from Art Collection API
 * @param {string} id - Artwork ID
 * @returns {Promise<Object>} Artwork data
 */
export async function getArtworkById(id) {
  try {
    console.log('🔍 Fetching artwork by ID from Art Collection API:', id);
    
    const response = await axios.get(`${API_BASE}/api/art-collection/artwork/${id}`, {
      timeout: 30000
    });

    console.log('✅ Art Collection artwork response:', {
      status: response.status
    });

    return response.data?.data || null;
  } catch (err) {
    console.error('❌ Error fetching artwork by ID:', err);
    throw new Error(err.response?.data?.error || err.message || 'Failed to fetch artwork');
  }
}
