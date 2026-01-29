/**
 * Visual-based Pricing Service
 * Estimates artwork prices based on visual analysis, dimensions, and museum comparables
 * Alternative approach when auction APIs are unavailable
 */

const { analyzeImage } = require('./googleVisionService');
const metProvider = require('./metMuseumProvider');
const aicProvider = require('./artInstituteProvider');

/**
 * Estimate price based on visual analysis and comparables
 * @param {Object} params - Pricing parameters
 * @param {string} params.imageUrl - Image URL
 * @param {string} params.base64Image - Base64 image
 * @param {Object} params.metadata - Artwork metadata
 * @returns {Promise<Object>} Pricing estimate
 */
async function estimatePriceFromVisualAnalysis({ imageUrl, base64Image, metadata = {} }) {
  const { title, year, widthCm, heightCm, medium } = metadata;
  
  try {
    // 1. Visual Analysis
    let analysis = null;
    try {
      analysis = await analyzeImage(imageUrl, base64Image);
    } catch (err) {
      console.log('⚠️ Visual analysis unavailable, using metadata only');
    }

    // 2. Find museum comparables
    const searchTerms = [];
    if (title) searchTerms.push(title);
    if (medium) searchTerms.push(medium);
    const searchQuery = searchTerms.join(' ');

    let museumComps = { met: [], aic: [] };
    if (searchQuery) {
      try {
        museumComps.met = await metProvider.searchArtworks({ q: searchQuery, limit: 5 });
      } catch (err) {
        console.log('⚠️ Met Museum search failed');
      }
      
      try {
        museumComps.aic = await aicProvider.searchArtworks({ q: searchQuery, limit: 5 });
      } catch (err) {
        console.log('⚠️ Art Institute search failed');
      }
    }

    // 3. Calculate base price from dimensions and medium
    const basePrice = calculateBasePrice({ widthCm, heightCm, medium, analysis });

    // 4. Apply multipliers based on analysis
    const multipliers = calculateMultipliers({ analysis, museumComps, year, medium });

    // 5. Calculate final estimate
    const estimatedMin = Math.round(basePrice * multipliers.min);
    const estimatedMax = Math.round(basePrice * multipliers.max);

    // 6. Determine confidence
    let confidence = 'low';
    if (analysis && analysis.labels && analysis.labels.length > 5) {
      confidence = 'medium';
    }
    if (museumComps.met.length > 0 || museumComps.aic.length > 0) {
      confidence = 'medium';
    }
    if (analysis && museumComps.met.length > 0 && museumComps.aic.length > 0) {
      confidence = 'high';
    }

    // 7. Build explainability
    const factors = [];
    if (widthCm && heightCm) {
      const area = (widthCm * heightCm) / 10000; // Convert to square meters
      factors.push(`גודל: ${area.toFixed(2)} מ"ר`);
    }
    if (medium) {
      factors.push(`טכניקה: ${medium}`);
    }
    if (analysis && analysis.labels && analysis.labels.length > 0) {
      const topLabels = analysis.labels.slice(0, 3).map(l => l.description).join(', ');
      factors.push(`סגנון/תוכן: ${topLabels}`);
    }
    if (museumComps.met.length > 0 || museumComps.aic.length > 0) {
      factors.push(`נמצאו ${museumComps.met.length + museumComps.aic.length} יצירות דומות במוזיאונים`);
    }

    return {
      suggested: {
        range: [estimatedMin, estimatedMax],
        currency: 'USD',
        basedOn: 'visual_analysis',
        confidence: confidence
      },
      explainability: {
        methodology: 'הערכת מחיר מבוססת ניתוח ויזואלי, ממדים, טכניקה והשוואה ליצירות במוזיאונים',
        factors: factors,
        source: 'Visual Analysis + Museum Comparables',
        disclaimer: 'זוהי הערכה ראשונית בלבד. מומלץ להתייעץ עם מעריך מחירים מקצועי לקבלת הערכה מדויקת יותר.'
      }
    };

  } catch (error) {
    console.error('❌ Visual pricing estimation error:', error);
    throw error;
  }
}

/**
 * Calculate base price from dimensions and medium
 */
function calculateBasePrice({ widthCm, heightCm, medium, analysis }) {
  // Base price per square meter (in USD)
  const basePrices = {
    'oil on canvas': 500,
    'acrylic on canvas': 300,
    'watercolor': 200,
    'drawing': 150,
    'print': 50,
    'photography': 100,
    'mixed media': 250,
    'default': 200
  };

  // Get medium type
  let mediumType = 'default';
  if (medium) {
    const mediumLower = medium.toLowerCase();
    for (const [key, value] of Object.entries(basePrices)) {
      if (mediumLower.includes(key)) {
        mediumType = key;
        break;
      }
    }
  }

  // Calculate area
  let area = 1; // Default 1 square meter
  if (widthCm && heightCm) {
    area = (widthCm * heightCm) / 10000; // Convert to square meters
    // Minimum area of 0.1 sqm
    area = Math.max(area, 0.1);
  }

  // Base price calculation
  let basePrice = basePrices[mediumType] * area;

  // Adjust based on analysis quality
  if (analysis && analysis.labels && analysis.labels.length > 10) {
    // More detailed analysis = higher base
    basePrice *= 1.2;
  }

  return basePrice;
}

/**
 * Calculate price multipliers based on various factors
 */
function calculateMultipliers({ analysis, museumComps, year, medium }) {
  let minMultiplier = 0.5;
  let maxMultiplier = 2.0;

  // Adjust based on museum comparables
  const totalComps = museumComps.met.length + museumComps.aic.length;
  if (totalComps > 0) {
    // Found comparables = higher confidence = wider range
    minMultiplier = 0.6;
    maxMultiplier = 2.5;
  }

  // Adjust based on visual analysis quality
  if (analysis) {
    if (analysis.labels && analysis.labels.length > 5) {
      // Good analysis = more confidence
      minMultiplier = Math.max(minMultiplier, 0.7);
      maxMultiplier = Math.min(maxMultiplier, 2.2);
    }

    // Dominant colors - more colors = more complex = potentially higher value
    if (analysis.dominantColors && analysis.dominantColors.length > 5) {
      maxMultiplier *= 1.1;
    }
  }

  // Adjust based on year (recent works might be valued differently)
  if (year) {
    const currentYear = new Date().getFullYear();
    const age = currentYear - parseInt(year);
    if (age < 10) {
      // Very recent = might be lower
      maxMultiplier *= 0.9;
    } else if (age > 50) {
      // Older = might be higher
      maxMultiplier *= 1.1;
    }
  }

  return {
    min: minMultiplier,
    max: maxMultiplier
  };
}

module.exports = {
  estimatePriceFromVisualAnalysis,
  calculateBasePrice,
  calculateMultipliers
};
