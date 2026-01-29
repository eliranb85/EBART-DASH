/**
 * Analyze and Price endpoint
 * POST /api/analyze-and-price
 * 
 * Analyzes artwork image, finds world comparables, and estimates pricing
 */

const express = require('express');
const router = express.Router();
const { analyzeImage } = require('../services/googleVisionService');
const metProvider = require('../services/metMuseumProvider');
const aicProvider = require('../services/artInstituteProvider');
const artCollectionModule = require('./art-collection');
const fetchAuctionRecords = artCollectionModule.fetchAuctionRecords;
const { estimatePriceWithAI, estimatePriceByRules } = require('../services/aiPricingService');

/**
 * POST /api/analyze-and-price
 * Body: {
 *   imageUrl?: string,
 *   base64Image?: string,
 *   title?: string,
 *   year?: number,
 *   widthCm?: number,
 *   heightCm?: number,
 *   medium?: string,
 *   artistId?: string
 * }
 */
router.post('/', async (req, res) => {
  try {
    const { imageUrl, base64Image, title, year, widthCm, heightCm, medium, artistId } = req.body;

    // Validate input
    if (!imageUrl && !base64Image) {
      return res.status(400).json({
        error: 'Image required',
        details: 'Please provide either imageUrl or base64Image'
      });
    }

    const warnings = [];
    const results = {
      analysis: {
        dominantColors: [],
        labels: [],
        webMatches: []
      },
      worldComps: {
        met: [],
        aic: []
      },
      pricing: {
        auction: null,
        listings: null,
        suggested: null,
        explainability: {}
      }
    };

    // 1. Visual Analysis (Google Vision)
    try {
      console.log('🔍 Starting visual analysis...');
      const analysis = await analyzeImage(imageUrl, base64Image);
      
      if (analysis.error) {
        warnings.push('Visual analysis unavailable: ' + analysis.error);
      } else {
        results.analysis = {
          dominantColors: analysis.dominantColors || [],
          labels: analysis.labels || [],
          webMatches: analysis.webMatches || []
        };
      }
    } catch (error) {
      console.error('❌ Visual analysis error:', error.message);
      warnings.push('Visual analysis failed: ' + (error.message || 'Unknown error'));
    }

    // 2. World Museum Comparables
    // Build search query from available metadata
    const searchTerms = [];
    if (title) searchTerms.push(title);
    if (medium) searchTerms.push(medium);
    const searchQuery = searchTerms.join(' ');

    if (searchQuery) {
      // Met Museum
      try {
        console.log('🔍 Searching Met Museum...');
        const metResults = await metProvider.searchArtworks({ q: searchQuery, limit: 5 });
        results.worldComps.met = metResults;
      } catch (error) {
        console.error('❌ Met Museum search error:', error.message);
        warnings.push('Met Museum search failed: ' + error.message);
      }

      // Art Institute of Chicago
      try {
        console.log('🔍 Searching Art Institute of Chicago...');
        const aicResults = await aicProvider.searchArtworks({ q: searchQuery, limit: 5 });
        results.worldComps.aic = aicResults;
      } catch (error) {
        console.error('❌ Art Institute search error:', error.message);
        warnings.push('Art Institute search failed: ' + error.message);
      }
    } else {
      warnings.push('No search terms available for museum comparables');
    }

    // 3. Price Comps (Auction + Listings)
    if (artistId) {
      try {
        console.log('💰 Fetching auction records...');
        const auctionResult = await fetchAuctionRecords(artistId, 50);
        
        if (auctionResult.value && auctionResult.value.length > 0) {
          const records = auctionResult.value;
          
          // Calculate price statistics
          const prices = records
            .map(r => {
              const price = r.price || r.salePrice || r.hammerPrice || r.estimate;
              return typeof price === 'string' ? parseFloat(price.replace(/[^0-9.]/g, '')) : price;
            })
            .filter(p => !isNaN(p) && p > 0);
          
          const avgPrice = prices.length > 0 
            ? prices.reduce((a, b) => a + b, 0) / prices.length 
            : null;
          const minPrice = prices.length > 0 ? Math.min(...prices) : null;
          const maxPrice = prices.length > 0 ? Math.max(...prices) : null;
          const medianPrice = prices.length > 0 
            ? prices.sort((a, b) => a - b)[Math.floor(prices.length / 2)]
            : null;

          results.pricing.auction = {
            records: records.slice(0, 10), // Top 10 most recent
            stats: {
              count: records.length,
              average: avgPrice,
              min: minPrice,
              max: maxPrice,
              median: medianPrice
            },
            fromCache: auctionResult.fromCache || false,
            lastUpdated: auctionResult.lastUpdated,
            cacheAgeSeconds: auctionResult.cacheAgeSeconds
          };

          // Suggested price range (based on auction data)
          if (medianPrice && avgPrice) {
            const suggestedLow = Math.round(medianPrice * 0.7);
            const suggestedHigh = Math.round(medianPrice * 1.3);
            results.pricing.suggested = {
              range: [suggestedLow, suggestedHigh],
              currency: 'USD',
              basedOn: 'auction_median',
              confidence: records.length >= 5 ? 'medium' : 'low'
            };
          }

          results.pricing.explainability = {
            source: 'Art Collection API - Past Auction Records',
            recordCount: records.length,
            priceRange: minPrice && maxPrice ? [minPrice, maxPrice] : null,
            methodology: `הערכת המחיר מבוססת על ${records.length} רשומות מכירות פומביות היסטוריות של יצירות האמן. המחיר המוצע מחושב לפי חציון המחירים בשוק, עם טווח של ±30% לשינויים בגודל, מצב ותקופה.`
          };

          if (auctionResult.warning) {
            warnings.push(auctionResult.warning);
          }
        } else {
          warnings.push('לא נמצאו רשומות מכירות פומביות עבור האמן הזה');
          results.pricing.explainability = {
            methodology: 'לא ניתן לספק הערכת מחיר - לא נמצאו רשומות מכירות פומביות עבור האמן'
          };
        }
      } catch (error) {
        console.error('❌ Auction records error:', error.message);
        warnings.push('נתוני מכירות פומביות לא זמינים: ' + (error.message || 'שגיאה לא ידועה'));
        results.pricing.explainability = {
          methodology: 'לא ניתן לספק הערכת מחיר - שגיאה בשליפת נתוני מכירות פומביות'
        };
      }
    } else {
      // No Artist ID - use AI-based pricing estimation
      console.log('💡 No Artist ID provided - attempting AI-based pricing...');
      
      try {
        const aiPricing = await estimatePriceWithAI({
          analysis: results.analysis,
          worldComps: results.worldComps,
          metadata: {
            title,
            year,
            dimensions: widthCm && heightCm ? `${widthCm}x${heightCm} cm` : null,
            medium,
            widthCm,
            heightCm
          }
        });

        results.pricing.suggested = aiPricing.suggested;
        results.pricing.explainability = aiPricing.explainability;
        
        console.log('✅ AI pricing estimate completed');
      } catch (aiError) {
        console.error('❌ AI pricing failed:', aiError.message);
        warnings.push('הערכת מחיר מבוססת AI נכשלה - משתמש בהערכה בסיסית');
        
        // Fallback to rule-based estimation
        try {
          const rulePricing = estimatePriceByRules({
            analysis: results.analysis,
            metadata: { widthCm, heightCm, medium, dimensions: widthCm && heightCm ? `${widthCm}x${heightCm} cm` : null }
          });
          
          results.pricing.suggested = rulePricing.suggested;
          results.pricing.explainability = rulePricing.explainability;
          
          console.log('✅ Rule-based pricing estimate completed');
        } catch (ruleError) {
          console.error('❌ Rule-based pricing also failed:', ruleError.message);
          results.pricing.explainability = {
            methodology: 'לא ניתן לספק הערכת מחיר אוטומטית. מומלץ להתייעץ עם מעריך מחירים מקצועי.'
          };
        }
      }
    }

    // Listings (placeholder for future eBay integration)
    results.pricing.listings = {
      available: false,
      message: 'Listing comparables not yet implemented. eBay Browse API integration coming soon.'
    };

    // Return results
    res.json({
      success: true,
      ...results,
      warnings: warnings.length > 0 ? warnings : undefined,
      metadata: {
        title,
        year,
        dimensions: widthCm && heightCm ? `${widthCm}x${heightCm} cm` : null,
        medium
      }
    });

  } catch (error) {
    console.error('❌ Analyze and price error:', error);
    res.status(500).json({
      error: error.message || 'Failed to analyze and price artwork',
      details: error.details || 'An unexpected error occurred'
    });
  }
});

module.exports = router;
