/**
 * Museum Search API
 * Aggregates free museum APIs (Met, Art Institute, Cleveland, etc.)
 * No API keys required
 */

const express = require('express');
const router = express.Router();
const metProvider = require('../services/metMuseumProvider');
const aicProvider = require('../services/artInstituteProvider');
const clevelandProvider = require('../services/clevelandMuseumProvider');
const wikipediaProvider = require('../services/wikipediaProvider');

/**
 * GET /api/museum-search/artworks
 * Search artworks across multiple free museum APIs
 */
router.get('/artworks', async (req, res) => {
  try {
    const { q, limit = 20 } = req.query;
    
    if (!q) {
      return res.status(400).json({
        error: 'Search query is required',
        details: 'Please provide "q" query parameter'
      });
    }

    console.log('🔍 Searching museums for:', q);

    const results = {
      met: [],
      aic: [],
      cleveland: [],
      total: 0
    };

    // Search all museums in parallel
    const [metResults, aicResults, clevelandResults] = await Promise.allSettled([
      metProvider.searchArtworks({ q, limit: Math.floor(limit / 3) }),
      aicProvider.searchArtworks({ q, limit: Math.floor(limit / 3) }),
      clevelandProvider.searchArtworks({ q, limit: Math.floor(limit / 3) })
    ]);

    if (metResults.status === 'fulfilled') {
      results.met = metResults.value || [];
    }
    if (aicResults.status === 'fulfilled') {
      results.aic = aicResults.value || [];
    }
    if (clevelandResults.status === 'fulfilled') {
      results.cleveland = clevelandResults.value || [];
    }

    results.total = results.met.length + results.aic.length + results.cleveland.length;

    res.json({
      success: true,
      query: q,
      ...results,
      providers: [
        { name: 'Metropolitan Museum of Art', count: results.met.length },
        { name: 'Art Institute of Chicago', count: results.aic.length },
        { name: 'Cleveland Museum of Art', count: results.cleveland.length }
      ]
    });

  } catch (error) {
    console.error('❌ Museum search error:', error);
    res.status(500).json({
      error: error.message || 'Failed to search museums',
      details: 'An unexpected error occurred'
    });
  }
});

/**
 * GET /api/museum-search/artist-info
 * Get artist information from Wikipedia
 */
router.get('/artist-info', async (req, res) => {
  try {
    const { artistName } = req.query;
    
    if (!artistName) {
      return res.status(400).json({
        error: 'Artist name is required',
        details: 'Please provide "artistName" query parameter'
      });
    }

    console.log('🔍 Searching Wikipedia for artist:', artistName);

    const artistInfo = await wikipediaProvider.searchArtist(artistName);

    if (!artistInfo) {
      return res.status(404).json({
        error: 'Artist not found',
        details: `No information found for: ${artistName}`
      });
    }

    res.json({
      success: true,
      artist: artistInfo
    });

  } catch (error) {
    console.error('❌ Artist info search error:', error);
    res.status(500).json({
      error: error.message || 'Failed to search artist information',
      details: 'An unexpected error occurred'
    });
  }
});

/**
 * GET /api/museum-search/movement-info
 * Get art movement information from Wikipedia
 */
router.get('/movement-info', async (req, res) => {
  try {
    const { movementName } = req.query;
    
    if (!movementName) {
      return res.status(400).json({
        error: 'Movement name is required',
        details: 'Please provide "movementName" query parameter'
      });
    }

    console.log('🔍 Searching Wikipedia for movement:', movementName);

    const movementInfo = await wikipediaProvider.searchArtMovement(movementName);

    if (!movementInfo) {
      return res.status(404).json({
        error: 'Movement not found',
        details: `No information found for: ${movementName}`
      });
    }

    res.json({
      success: true,
      movement: movementInfo
    });

  } catch (error) {
    console.error('❌ Movement info search error:', error);
    res.status(500).json({
      error: error.message || 'Failed to search movement information',
      details: 'An unexpected error occurred'
    });
  }
});

module.exports = router;
