/**
 * Wikipedia API provider
 * Free, no API key required
 * Information about artists, art movements, art history
 */

const axios = require('axios');
const { retryWithBackoff } = require('../utils/retryHelper');
const { circuitBreakers } = require('../utils/circuitBreaker');
const cache = require('../utils/cache');

const WIKIPEDIA_API_BASE = 'https://en.wikipedia.org/api/rest_v1';

/**
 * Search for artist information on Wikipedia
 * @param {Object} params - Search parameters
 * @param {string} params.artistName - Artist name to search
 * @returns {Promise<Object|null>} Artist information
 */
async function searchArtist(artistName) {
  if (!artistName) {
    return null;
  }

  // Check cache first
  const cacheKey = cache.generateKey('wikipedia_artist', artistName);
  const cached = cache.get(cacheKey);
  if (cached) {
    console.log('✅ Returning cached Wikipedia results');
    return cached.value || null;
  }

  try {
    // First, search for the page
    const searchResponse = await retryWithBackoff(async () => {
      return await axios.get('https://en.wikipedia.org/w/api.php', {
        params: {
          action: 'query',
          list: 'search',
          srsearch: artistName,
          format: 'json',
          srlimit: 1
        },
        timeout: 10000
      });
    }, {
      maxRetries: 2,
      baseDelay: 500,
      maxDelay: 5000
    });

    const searchResults = searchResponse.data.query?.search || [];
    if (searchResults.length === 0) {
      return null;
    }

    const pageTitle = searchResults[0].title;

    // Get page summary
    const summaryResponse = await retryWithBackoff(async () => {
      return await axios.get(`${WIKIPEDIA_API_BASE}/page/summary/${encodeURIComponent(pageTitle)}`, {
        timeout: 10000
      });
    }, {
      maxRetries: 2,
      baseDelay: 500,
      maxDelay: 5000
    });

    const summary = summaryResponse.data;

    // Get full page content (extract)
    const extractResponse = await retryWithBackoff(async () => {
      return await axios.get('https://en.wikipedia.org/w/api.php', {
        params: {
          action: 'query',
          titles: pageTitle,
          prop: 'extracts',
          exintro: true,
          explaintext: true,
          format: 'json'
        },
        timeout: 10000
      });
    }, {
      maxRetries: 2,
      baseDelay: 500,
      maxDelay: 5000
    });

    const pages = extractResponse.data.query?.pages || {};
    const pageId = Object.keys(pages)[0];
    const extract = pages[pageId]?.extract || summary.extract;

    const artistInfo = {
      name: summary.title,
      description: summary.description,
      extract: extract,
      thumbnail: summary.thumbnail?.source || null,
      url: summary.content_urls?.desktop?.page || summary.content_urls?.mobile?.page,
      birthDate: summary.birth_date || null,
      deathDate: summary.death_date || null,
      nationality: null, // Would need to parse from extract
      movement: null // Would need to parse from extract
    };

    // Cache the result
    cache.set(cacheKey, artistInfo, 7 * 24 * 60 * 60 * 1000); // 7 days

    return artistInfo;

  } catch (error) {
    console.error('❌ Error searching Wikipedia:', error.message);
    return null;
  }
}

/**
 * Search for art movement information
 * @param {string} movementName - Art movement name
 * @returns {Promise<Object|null>} Movement information
 */
async function searchArtMovement(movementName) {
  if (!movementName) {
    return null;
  }

  const cacheKey = cache.generateKey('wikipedia_movement', movementName);
  const cached = cache.get(cacheKey);
  if (cached) {
    return cached.value || null;
  }

  try {
    const response = await retryWithBackoff(async () => {
      return await axios.get(`${WIKIPEDIA_API_BASE}/page/summary/${encodeURIComponent(movementName)}`, {
        timeout: 10000
      });
    }, {
      maxRetries: 2,
      baseDelay: 500,
      maxDelay: 5000
    });

    const summary = response.data;

    const movementInfo = {
      name: summary.title,
      description: summary.description,
      extract: summary.extract,
      thumbnail: summary.thumbnail?.source || null,
      url: summary.content_urls?.desktop?.page
    };

    cache.set(cacheKey, movementInfo, 7 * 24 * 60 * 60 * 1000); // 7 days

    return movementInfo;

  } catch (error) {
    console.error('❌ Error searching Wikipedia for movement:', error.message);
    return null;
  }
}

module.exports = {
  searchArtist,
  searchArtMovement,
  providerName: 'Wikipedia'
};
