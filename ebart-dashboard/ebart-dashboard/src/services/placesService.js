import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

/**
 * Geocode an address to lat/lng
 * @param {string} address - Address to geocode
 * @returns {Promise<{ formattedAddress: string, location: { lat, lng } }>}
 */
export async function geocodeAddress(address) {
  const response = await axios.get(`${API_BASE}/api/places/geocode`, {
    params: {
      address: address.trim(),
      _: Date.now()
    },
    timeout: 15000
  });
  if (!response.data?.ok) throw new Error(response.data?.error || 'Geocode failed');
  return {
    formattedAddress: response.data.formattedAddress,
    location: response.data.location
  };
}

/**
 * Get galleries near a point
 * Backend: GET /api/places/galleries?lat=&lng=&radius=&keyword=&minRating=&nocache=
 *
 * @param {Object} params
 * @param {number} params.lat
 * @param {number} params.lng
 * @param {number} [params.radius=10000] - meters
 * @param {string} [params.keyword='contemporary art gallery']
 * @param {number} [params.minRating]
 * @param {boolean} [params.nocache]
 * @returns {Promise<{ center, radius, keyword, totalFound, items, fromCache?, expandedRadiusUsedKm?, debugReasons? }>}
 */
export async function getGalleriesNearby({
  lat,
  lng,
  radius = 10000,
  keyword = 'contemporary art gallery',
  minRating,
  nocache
}) {
  const params = { lat, lng, radius, keyword, _: Date.now() };
  if (minRating != null && minRating !== '') params.minRating = Number(minRating);
  if (nocache) params.nocache = '1';

  const response = await axios.get(`${API_BASE}/api/places/galleries`, {
    params,
    timeout: 15000
  });

  if (!response.data?.ok) throw new Error(response.data?.error || 'Galleries search failed');

  return {
    center: response.data.center,
    radius: response.data.radius,
    keyword: response.data.keyword,
    totalFound: response.data.totalFound,
    items: response.data.items || [],
    fromCache: response.data.fromCache,
    expandedRadiusUsedKm: response.data.expandedRadiusUsedKm,
    debugReasons: response.data.debugReasons
  };
}

/**
 * Get place details by placeId
 * @param {string} placeId
 * @returns {Promise<Object>}
 */
export async function getPlaceDetails(placeId) {
  const response = await axios.get(`${API_BASE}/api/places/details`, {
    params: { placeId },
    timeout: 15000
  });
  if (!response.data?.ok) throw new Error(response.data?.error || 'Details failed');
  return response.data.result;
}

/**
 * Autocomplete for address input
 * @param {string} input - Partial address
 * @returns {Promise<Array<{ placeId, description, mainText, secondaryText }>>}
 */
export async function getAutocompleteSuggestions(input) {
  const trimmed = (input || '').trim();
  if (trimmed.length < 2) return [];
  const response = await axios.get(`${API_BASE}/api/places/autocomplete`, {
    params: { input: trimmed },
    timeout: 10000
  });
  if (!response.data?.ok) return [];
  return response.data.predictions || [];
}

/**
 * Get saved gallery searches
 * @returns {Promise<Array>}
 */
export async function getSavedSearches() {
  const response = await axios.get(`${API_BASE}/api/places/saved-searches`, { timeout: 10000 });
  if (!response.data?.ok) throw new Error(response.data?.error || 'Failed to load saved searches');
  return response.data.items || [];
}

/**
 * Save current search to table
 * @param {Object} params - { address, lat, lng, radius, keyword, minRating }
 * @returns {Promise<Object>}
 */
export async function saveSearch(params) {
  const response = await axios.post(`${API_BASE}/api/places/saved-searches`, params, { timeout: 10000 });
  if (!response.data?.ok) throw new Error(response.data?.error || 'Failed to save search');
  return response.data.item;
}

/**
 * Delete a saved search
 * @param {string} id - MongoDB _id
 */
export async function deleteSavedSearch(id) {
  const response = await axios.delete(`${API_BASE}/api/places/saved-searches/${id}`, { timeout: 10000 });
  if (!response.data?.ok) throw new Error(response.data?.error || 'Failed to delete');
}
