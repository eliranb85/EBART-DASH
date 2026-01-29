/**
 * Google Cloud Vision API service
 * Provides visual analysis: colors, labels, web detection
 * Pluggable interface - can be swapped with AWS Rekognition later
 */

const axios = require('axios');
const { retryWithBackoff } = require('../utils/retryHelper');
const { circuitBreakers } = require('../utils/circuitBreaker');
require('dotenv').config();

const GOOGLE_VISION_API_KEY = process.env.GOOGLE_VISION_API_KEY;
const GOOGLE_VISION_API_URL = 'https://vision.googleapis.com/v1/images:annotate';

/**
 * Analyze image using Google Vision API
 * @param {string} imageUrl - URL of the image
 * @param {string} base64Image - Base64 encoded image (alternative to imageUrl)
 * @returns {Promise<Object>} Analysis results
 */
async function analyzeImage(imageUrl, base64Image) {
  if (!GOOGLE_VISION_API_KEY) {
    console.warn('⚠️ Google Vision API key not configured');
    return {
      error: 'Google Vision API not configured',
      dominantColors: [],
      labels: [],
      webMatches: []
    };
  }

  const breaker = circuitBreakers.googleVision;
  if (!breaker.canAttempt()) {
    throw {
      code: 'CIRCUIT_BREAKER_OPEN',
      message: 'Google Vision API circuit breaker is open'
    };
  }

  try {
    // Prepare image source
    let imageSource = {};
    if (base64Image) {
      // Remove data URL prefix if present
      const base64Data = base64Image.replace(/^data:image\/[a-z]+;base64,/, '');
      imageSource = { content: base64Data };
    } else if (imageUrl) {
      imageSource = { source: { imageUri: imageUrl } };
    } else {
      throw new Error('Either imageUrl or base64Image must be provided');
    }

    // Build request
    const requestBody = {
      requests: [{
        image: imageSource,
        features: [
          { type: 'IMAGE_PROPERTIES', maxResults: 10 }, // For colors
          { type: 'LABEL_DETECTION', maxResults: 20 },  // For labels
          { type: 'WEB_DETECTION', maxResults: 10 }      // For similar images
        ]
      }]
    };

    const response = await retryWithBackoff(async () => {
      return await axios.post(
        `${GOOGLE_VISION_API_URL}?key=${GOOGLE_VISION_API_KEY}`,
        requestBody,
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 30000
        }
      );
    }, {
      maxRetries: 3,
      baseDelay: 1000,
      maxDelay: 10000
    });

    breaker.recordSuccess();

    const annotations = response.data.responses[0];
    
    // Extract dominant colors
    const dominantColors = annotations.imagePropertiesAnnotation?.dominantColors?.colors?.map(color => ({
      color: `rgb(${color.color.red}, ${color.color.green}, ${color.color.blue})`,
      score: color.score,
      pixelFraction: color.pixelFraction
    })) || [];

    // Extract labels
    const labels = annotations.labelAnnotations?.map(label => ({
      description: label.description,
      score: label.score,
      mid: label.mid
    })) || [];

    // Extract web matches (visually similar images)
    const webMatches = annotations.webDetection?.visuallySimilarImages?.map(img => ({
      url: img.url,
      score: img.score
    })) || [];

    return {
      dominantColors,
      labels,
      webMatches,
      fullMatchingImages: annotations.webDetection?.fullMatchingImages || [],
      partialMatchingImages: annotations.webDetection?.partialMatchingImages || [],
      pagesWithMatchingImages: annotations.webDetection?.pagesWithMatchingImages || []
    };

  } catch (error) {
    breaker.recordFailure();
    
    if (error.code === 'CIRCUIT_BREAKER_OPEN') {
      throw error;
    }

    throw {
      code: error.response?.status === 503 ? 'SERVICE_UNAVAILABLE' :
            error.response?.status === 429 ? 'RATE_LIMIT' :
            error.code === 'ETIMEDOUT' ? 'TIMEOUT' : 'API_ERROR',
      message: error.message || 'Failed to analyze image with Google Vision API',
      status: error.response?.status
    };
  }
}

module.exports = { analyzeImage };
