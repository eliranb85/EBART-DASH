import axios from 'axios';

const API_BASE = 'http://localhost:5000';

/**
 * Search artworks across multiple free museum APIs
 * @param {Object} params - Search parameters
 * @param {string} params.q - Search query
 * @param {number} params.limit - Maximum results (default: 20)
 * @returns {Promise<Object>} Search results from all museums
 */
export async function searchMuseumArtworks({ q, limit = 20 }) {
  try {
    console.log('🔍 Searching museums:', { q, limit });
    
    const response = await axios.get(`${API_BASE}/api/museum-search/artworks`, {
      params: { q, limit },
      timeout: 30000
    });

    console.log('✅ Museum search response:', {
      status: response.status,
      total: response.data?.total || 0
    });

    return response.data || { met: [], aic: [], cleveland: [], total: 0 };
  } catch (err) {
    console.error('❌ Error searching museums:', err);
    throw new Error(err.response?.data?.error || err.message || 'Failed to search museums');
  }
}

/**
 * Get artist information from Wikipedia
 * @param {string} artistName - Artist name
 * @returns {Promise<Object>} Artist information
 */
export async function getArtistInfo(artistName) {
  try {
    console.log('🔍 Getting artist info from Wikipedia:', artistName);
    
    const response = await axios.get(`${API_BASE}/api/museum-search/artist-info`, {
      params: { artistName },
      timeout: 15000
    });

    console.log('✅ Artist info response:', {
      status: response.status
    });

    return response.data?.artist || null;
  } catch (err) {
    console.error('❌ Error getting artist info:', err);
    throw new Error(err.response?.data?.error || err.message || 'Failed to get artist information');
  }
}

/**
 * Get art movement information from Wikipedia
 * @param {string} movementName - Movement name
 * @returns {Promise<Object>} Movement information
 */
export async function getMovementInfo(movementName) {
  try {
    console.log('🔍 Getting movement info from Wikipedia:', movementName);
    
    const response = await axios.get(`${API_BASE}/api/museum-search/movement-info`, {
      params: { movementName },
      timeout: 15000
    });

    console.log('✅ Movement info response:', {
      status: response.status
    });

    return response.data?.movement || null;
  } catch (err) {
    console.error('❌ Error getting movement info:', err);
    throw new Error(err.response?.data?.error || err.message || 'Failed to get movement information');
  }
}
