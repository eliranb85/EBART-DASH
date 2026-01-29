/**
 * Artsy API provider for auction results and artwork prices
 * Note: Public API is being retired July 2025, but still functional
 * Free access to auction sales data
 */

const axios = require('axios');
const { retryWithBackoff } = require('../utils/retryHelper');
const { circuitBreakers } = require('../utils/circuitBreaker');
const cache = require('../utils/cache');

const ARTSY_API_BASE = 'https://api.artsy.net/api';
// Artsy uses OAuth2 - but public API allows some endpoints without auth
// For sales/auctions, we can access published sales

/**
 * Search for auction sales by artist
 * @param {Object} params - Search parameters
 * @param {string} params.artistId - Artsy artist ID
 * @param {string} params.artistName - Artist name (alternative to ID)
 * @param {number} params.limit - Maximum results (default: 50)
 * @returns {Promise<Array>} Array of auction sale records
 */
async function searchAuctionSales(params = {}) {
  const { artistId, artistName, limit = 50 } = params;
  
  if (!artistId && !artistName) {
    return [];
  }

  const breaker = circuitBreakers.artsy || circuitBreakers.artCollection; // Reuse existing breaker
  if (!breaker.canAttempt()) {
    console.log('🔴 Artsy API circuit breaker is open');
    // Try to return cached data
    const cacheKey = cache.generateKey('artsy_sales', artistId || artistName, limit);
    const cached = cache.get(cacheKey);
    if (cached) {
      return cached.value || [];
    }
    return [];
  }

  try {
    // First, if we have artistName but not artistId, search for the artist
    let finalArtistId = artistId;
    
    if (artistName && !artistId) {
      try {
        const artistSearchResponse = await retryWithBackoff(async () => {
          return await axios.get(`${ARTSY_API_BASE}/artists`, {
            params: {
              q: artistName,
              size: 1
            },
            headers: {
              'Accept': 'application/vnd.artsy-v2+json'
            },
            timeout: 15000
          });
        }, {
          maxRetries: 2,
          baseDelay: 500,
          maxDelay: 5000
        });

        const artists = artistSearchResponse.data._embedded?.artists || [];
        if (artists.length > 0) {
          finalArtistId = artists[0].id;
          console.log(`✅ Found Artsy artist ID: ${finalArtistId} for name: ${artistName}`);
        }
      } catch (err) {
        console.log('⚠️ Could not find artist ID, will search by name in sales');
      }
    }

    // Search for published sales/auctions
    const response = await retryWithBackoff(async () => {
      const searchParams = {
        published: true,
        is_auction: true,
        size: Math.min(limit, 100) // Artsy max is usually 100
      };
      
      // If we have artist ID, we can filter by artist
      // Otherwise, we'll search in sale artworks
      return await axios.get(`${ARTSY_API_BASE}/sales`, {
        params: searchParams,
        headers: {
          'Accept': 'application/vnd.artsy-v2+json'
        },
        timeout: 20000
      });
    }, {
      maxRetries: 3,
      baseDelay: 1000,
      maxDelay: 10000
    });

    breaker.recordSuccess();

    const sales = response.data._embedded?.sales || [];
    
    // Filter by artist if we have artistId
    let filteredSales = sales;
    if (finalArtistId) {
      // Get artworks from each sale and filter by artist
      const salesWithArtworks = await Promise.allSettled(
        sales.slice(0, 20).map(async (sale) => {
          try {
            const artworksResponse = await axios.get(`${ARTSY_API_BASE}/artworks`, {
              params: {
                sale_id: sale.id,
                artist_id: finalArtistId,
                size: 10
              },
              headers: {
                'Accept': 'application/vnd.artsy-v2+json'
              },
              timeout: 10000
            });
            
            const artworks = artworksResponse.data._embedded?.artworks || [];
            if (artworks.length > 0) {
              return {
                ...sale,
                artworks: artworks
              };
            }
          } catch (err) {
            // Skip this sale if error
          }
          return null;
        })
      );
      
      filteredSales = salesWithArtworks
        .filter(result => result.status === 'fulfilled' && result.value)
        .map(result => result.value);
    }

    // Transform to our format
    const auctionRecords = [];
    for (const sale of filteredSales.slice(0, limit)) {
      if (sale.artworks && sale.artworks.length > 0) {
        for (const artwork of sale.artworks) {
          auctionRecords.push({
            title: artwork.title,
            artist: artwork._links?.artists?.href ? 'Artist from Artsy' : 'Unknown',
            year: artwork.date,
            medium: artwork.medium,
            dimensions: artwork.dimensions?.in || artwork.dimensions?.cm,
            saleDate: sale.start_at || sale.end_at,
            auctionHouse: sale.name || 'Artsy',
            estimate: artwork.price || artwork.estimate_text,
            price: artwork.price,
            currency: artwork.currency || 'USD',
            lotNumber: artwork.lot_number,
            imageUrl: artwork._links?.image?.href || artwork.image_versions?.[0],
            saleUrl: sale._links?.self?.href
          });
        }
      } else {
        // Sale without artworks - add basic sale info
        auctionRecords.push({
          title: sale.name,
          saleDate: sale.start_at || sale.end_at,
          auctionHouse: sale.name || 'Artsy',
          saleUrl: sale._links?.self?.href
        });
      }
    }

    // Cache the results
    const cacheKey = cache.generateKey('artsy_sales', finalArtistId || artistName, limit);
    cache.set(cacheKey, auctionRecords, 24 * 60 * 60 * 1000); // 24 hours

    return auctionRecords;

  } catch (error) {
    breaker.recordFailure();
    console.error('❌ Error searching Artsy API:', error.message);
    
    // Try to return cached data
    const cacheKey = cache.generateKey('artsy_sales', artistId || artistName, limit);
    const cached = cache.get(cacheKey);
    if (cached) {
      console.log('✅ Returning cached Artsy data');
      return cached.value || [];
    }
    
    return [];
  }
}

/**
 * Get artwork by ID from Artsy
 * @param {string} artworkId - Artsy artwork ID
 * @returns {Promise<Object|null>} Artwork details
 */
async function getArtworkById(artworkId) {
  try {
    const response = await axios.get(`${ARTSY_API_BASE}/artworks/${artworkId}`, {
      headers: {
        'Accept': 'application/vnd.artsy-v2+json'
      },
      timeout: 10000
    });

    const artwork = response.data;
    return {
      id: artwork.id,
      title: artwork.title,
      artist: artwork._links?.artists?.href || 'Unknown',
      date: artwork.date,
      medium: artwork.medium,
      dimensions: artwork.dimensions,
      price: artwork.price,
      currency: artwork.currency,
      imageUrl: artwork._links?.image?.href
    };
  } catch (error) {
    console.error(`❌ Error fetching Artsy artwork ${artworkId}:`, error.message);
    return null;
  }
}

module.exports = {
  searchAuctionSales,
  getArtworkById,
  providerName: 'Artsy',
  note: 'Public API will be retired July 2025'
};
