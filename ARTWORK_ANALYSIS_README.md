# Artwork Analysis + Pricing Pipeline

## Overview

This pipeline provides comprehensive artwork analysis including:
- **Visual Analysis**: Colors, labels, and similar images using Google Cloud Vision API
- **World Comparables**: Similar artworks from Metropolitan Museum of Art and Art Institute of Chicago
- **Price Estimation**: Auction records and suggested pricing ranges

## Features

### Reliability
- **Retry with Exponential Backoff**: Automatically retries failed API calls (503, 429, timeouts)
- **Caching**: 24-hour cache for auction results to reduce API calls
- **Circuit Breaker**: Prevents API calls when service is down (opens after 5 failures, resets after 10 minutes)
- **Graceful Degradation**: Returns cached data when APIs are unavailable

### APIs Used

1. **Google Cloud Vision API**
   - Image Properties (dominant colors)
   - Label Detection
   - Web Detection (similar images)

2. **Metropolitan Museum of Art API** (Free/Open)
   - Search endpoint: `https://collectionapi.metmuseum.org/public/collection/v1/search`
   - Object endpoint: `https://collectionapi.metmuseum.org/public/collection/v1/objects/{id}`

3. **Art Institute of Chicago API** (Free/Open)
   - Search endpoint: `https://api.artic.edu/api/v1/artworks/search`

4. **Art Collection API** (Partner API)
   - Past auction records: `/artists/:id/past_auction_records`

## Environment Variables

Add to your `.env` file in the `server` directory:

```env
# Art Collection API (required for pricing)
artCollectionApi=YOUR_ART_COLLECTION_API_KEY

# Google Cloud Vision API (optional - for visual analysis)
GOOGLE_VISION_API_KEY=YOUR_GOOGLE_VISION_API_KEY
```

### Getting API Keys

1. **Art Collection API**: 
   - Visit https://partner.artcollection.io
   - Sign up for partner access
   - Get your API key from the dashboard

2. **Google Cloud Vision API**:
   - Go to https://console.cloud.google.com
   - Create a project or select existing
   - Enable "Cloud Vision API"
   - Create credentials (API Key)
   - Copy the key to your `.env` file

## Usage

### API Endpoint

**POST** `/api/analyze-and-price`

**Request Body:**
```json
{
  "imageUrl": "https://example.com/image.jpg",  // OR
  "base64Image": "data:image/jpeg;base64,...",  // Either imageUrl or base64Image required
  "title": "Artwork Title",                      // Optional
  "year": 2020,                                  // Optional
  "widthCm": 50,                                 // Optional
  "heightCm": 60,                                // Optional
  "medium": "oil on canvas",                     // Optional
  "artistId": "12345"                            // Optional - for pricing analysis
}
```

**Response:**
```json
{
  "success": true,
  "analysis": {
    "dominantColors": [
      { "color": "rgb(255, 0, 0)", "score": 0.8, "pixelFraction": 0.3 }
    ],
    "labels": [
      { "description": "Painting", "score": 0.95 }
    ],
    "webMatches": [
      { "url": "https://...", "score": 0.8 }
    ]
  },
  "worldComps": {
    "met": [...],
    "aic": [...]
  },
  "pricing": {
    "auction": {
      "records": [...],
      "stats": {
        "count": 25,
        "average": 50000,
        "min": 20000,
        "max": 100000,
        "median": 45000
      },
      "fromCache": false,
      "lastUpdated": "2024-01-01T12:00:00Z"
    },
    "suggested": {
      "range": [31500, 58500],
      "currency": "USD",
      "confidence": "medium"
    },
    "explainability": {
      "methodology": "Based on historical auction sales for this artist"
    }
  },
  "warnings": []
}
```

### Frontend Component

The `ArtworkAnalyzer` component is available in the dashboard under "ניתוח והערכת מחיר" tab.

## Architecture

### Files Structure

```
server/
├── utils/
│   ├── retryHelper.js          # Retry logic with exponential backoff
│   ├── circuitBreaker.js       # Circuit breaker implementation
│   └── cache.js                 # In-memory cache with TTL
├── services/
│   ├── googleVisionService.js  # Google Vision API integration
│   ├── metMuseumProvider.js    # Met Museum API provider
│   └── artInstituteProvider.js  # Art Institute API provider
└── routes/
    ├── art-collection.js       # Art Collection API (with retry/cache/circuit breaker)
    └── analyze-and-price.js    # Main analysis endpoint
```

### Retry Logic

- **Max Retries**: 3
- **Base Delay**: 1 second
- **Max Delay**: 10 seconds
- **Jitter**: Random 0-500ms added to prevent thundering herd
- **Retries on**: 503, 429, network errors, timeouts

### Caching

- **TTL**: 24 hours
- **Key Format**: `auction_records:${artistId}:${limit}`
- **Fallback**: Returns expired cache if available when API fails

### Circuit Breaker

- **Failure Threshold**: 5 consecutive failures
- **Reset Timeout**: 10 minutes
- **States**: CLOSED → OPEN → HALF_OPEN → CLOSED

## Error Handling

The system handles errors gracefully:

1. **Service Unavailable (503)**: Returns cached data if available
2. **Rate Limit (429)**: Retries with backoff
3. **Timeout**: Retries with backoff
4. **Circuit Breaker Open**: Returns cached data immediately, no API call
5. **Missing API Key**: Returns partial results (skips that service)

## Future Enhancements

- [ ] eBay Browse API integration for listing comparables
- [ ] MongoDB persistence for cache (instead of in-memory)
- [ ] AWS Rekognition as alternative to Google Vision
- [ ] Additional museum providers (Tate, Rijksmuseum, etc.)
- [ ] Machine learning model for price prediction
- [ ] Batch analysis for multiple artworks

## Troubleshooting

### Google Vision API not working
- Check that `GOOGLE_VISION_API_KEY` is set in `.env`
- Verify the API is enabled in Google Cloud Console
- Check API quotas and billing

### Art Collection API returns 503
- The circuit breaker will open after 5 failures
- Cached data will be returned automatically
- Wait 10 minutes for circuit breaker to reset

### No auction records found
- Verify the `artistId` is correct
- Check that the artist has auction records in Art Collection database
- Try a different artist ID

## License

Part of the EB Art Management System.
