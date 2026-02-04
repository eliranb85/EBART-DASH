const express = require("express");
const axios = require("axios");

const router = express.Router();

// ----------------------
// Simple in-memory cache
// ----------------------
const cache = new Map();
/**
 * @param {string} key
 * @param {number} ttlMs
 * @param {() => Promise<any>} fetcher
 */
async function cached(key, ttlMs, fetcher) {
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && hit.expiresAt > now) return { value: hit.value, fromCache: true };

  const value = await fetcher();
  cache.set(key, { value, expiresAt: now + ttlMs });
  return { value, fromCache: false };
}

function requireMapsKey(req, res) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) {
    res.status(500).json({ ok: false, error: "GOOGLE_MAPS_API_KEY not configured" });
    return null;
  }
  return key;
}

/**
 * GET /api/places/geocode?address=Tel%20Aviv
 */
router.get("/geocode", async (req, res) => {
  try {
    const key = requireMapsKey(req, res);
    if (!key) return;

    const address = (req.query.address || "").toString().trim();
    if (!address) return res.status(400).json({ ok: false, error: "address is required" });

    const cacheKey = `geocode:${address.toLowerCase()}`;
    const { value, fromCache } = await cached(cacheKey, 7 * 24 * 60 * 60 * 1000, async () => {
      const url = "https://maps.googleapis.com/maps/api/geocode/json";
      const { data } = await axios.get(url, {
        params: { address, key },
        timeout: 15000
      });

      if (data.status !== "OK" || !data.results?.length) {
        throw new Error(data.error_message || `Geocode failed: ${data.status}`);
      }

      const best = data.results[0];
      return {
        formattedAddress: best.formatted_address,
        location: best.geometry.location
      };
    });

    res.json({ ok: true, fromCache, ...value });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message || "Unexpected error" });
  }
});

/**
 * ✅ NEW: Places API (New)
 * GET /api/places/text?lat=..&lng=..&radius=10000&query=art%20gallery
 */
router.get("/text", async (req, res) => {
  try {
    const key = requireMapsKey(req, res);
    if (!key) return;

    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = Math.max(1000, Number(req.query.radius || 10000));
    const query = (req.query.query || "art gallery").toString().trim();
    const minRating = req.query.minRating ? Number(req.query.minRating) : null;
    const nocache = req.query.nocache === "1" || req.query.nocache === "true";

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ ok: false, error: "lat,lng are required numbers" });
    }
    if (!query) {
      return res.status(400).json({ ok: false, error: "query is required" });
    }

    function normalizeItems(places) {
      let items = (places || []).map((p) => {
        const name = p.displayName?.text || "—";
        const placeId = p.id || "";
        const loc = p.location || null;

        return {
          placeId,
          name,
          address: p.formattedAddress || "",
          rating: p.rating ?? null,
          ratingsCount: p.userRatingCount ?? null,
          location: loc?.latitude != null ? { lat: loc.latitude, lng: loc.longitude } : null,
          mapsUrl: p.googleMapsUri || null,
          photoUrl: null
        };
      });

      if (Number.isFinite(minRating)) {
        items = items.filter((x) => (x.rating ?? 0) >= minRating);
      }

      return items.slice(0, 15);
    }

    async function fetchTextSearch() {
      const url = "https://places.googleapis.com/v1/places:searchText";

      // ✅ חשוב: FieldMask חייב להיות HEADER, לא בגוף. זה פותר את "Unknown name fieldMask"
      const { data } = await axios.post(
        url,
        {
          textQuery: query,
          locationBias: {
            circle: {
              center: { latitude: lat, longitude: lng },
              radius
            }
          },
          languageCode: "he",
          regionCode: "IL",
          maxResultCount: 15
        },
        {
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": key,
            "X-Goog-FieldMask":
              "places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.location,places.googleMapsUri"
          },
          timeout: 15000
        }
      );

      const places = data?.places || [];
      const items = normalizeItems(places);

      return {
        center: { lat, lng },
        radius,
        query,
        totalFound: places.length,
        items
      };
    }

    const cacheKey = `text:v1:${lat},${lng}:${radius}:${query.toLowerCase()}:${minRating ?? "none"}`;
    const useCache = !nocache;

    let value;
    let fromCache = false;

    if (useCache) {
      const result = await cached(cacheKey, 12 * 60 * 60 * 1000, fetchTextSearch);
      value = result.value;
      fromCache = result.fromCache;
    } else {
      value = await fetchTextSearch();
    }

    // לא לשמור תוצאה ריקה
    if (value.items && value.items.length === 0) {
      cache.delete(cacheKey);
    }

    res.json({ ok: true, fromCache, ...value });
  } catch (e) {
    const msg =
      e?.response?.data?.error?.message ||
      e?.response?.data?.message ||
      e.message ||
      "Unexpected error";
    res.status(500).json({ ok: false, error: msg, raw: e?.response?.data });
  }
});

/**
 * Distance between two points in meters (Haversine).
 */
function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * GET /api/places/galleries?lat=..&lng=..&radius=10000&keyword=contemporary%20art%20gallery
 * Uses Places API (New) – searchText. Results are filtered to only places within the requested radius.
 */
router.get("/galleries", async (req, res) => {
  try {
    const key = requireMapsKey(req, res);
    if (!key) return;

    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radius = Math.max(1000, Number(req.query.radius || 10000));
    const keyword = (req.query.keyword || "contemporary art gallery").toString().trim();
    const minRating = req.query.minRating ? Number(req.query.minRating) : null;
    const nocache = req.query.nocache === "1" || req.query.nocache === "true";

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ ok: false, error: "lat,lng are required numbers" });
    }

    function normalizeItems(places, centerLat, centerLng, radiusMeters) {
      let items = (places || []).map((p) => {
        const name = p.displayName?.text || "—";
        const placeId = p.id || "";
        const loc = p.location || null;
        return {
          placeId,
          name,
          address: p.formattedAddress || "",
          rating: p.rating ?? null,
          ratingsCount: p.userRatingCount ?? null,
          location: loc?.latitude != null ? { lat: loc.latitude, lng: loc.longitude } : null,
          mapsUrl: p.googleMapsUri || null,
          photoUrl: null
        };
      });
      items = items.filter((item) => {
        if (item.location == null) return false;
        const d = distanceMeters(centerLat, centerLng, item.location.lat, item.location.lng);
        return d <= radiusMeters;
      });
      if (Number.isFinite(minRating)) {
        items = items.filter((x) => (x.rating ?? 0) >= minRating);
      }
      return items.slice(0, 15);
    }

    async function fetchGalleries() {
      const debugReasons = [];
      const url = "https://places.googleapis.com/v1/places:searchText";

      try {
        const { data } = await axios.post(
          url,
          {
            textQuery: keyword,
            locationBias: {
              circle: {
                center: { latitude: lat, longitude: lng },
                radius
              }
            },
            languageCode: "he",
            regionCode: "IL",
            maxResultCount: 40
          },
          {
            headers: {
              "Content-Type": "application/json",
              "X-Goog-Api-Key": key,
              "X-Goog-FieldMask":
                "places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.location,places.googleMapsUri"
            },
            timeout: 15000
          }
        );

        const places = data?.places || [];
        const items = normalizeItems(places, lat, lng, radius);
        return {
          center: { lat, lng },
          radius,
          keyword,
          totalFound: items.length,
          items,
          debugReasons: items.length === 0 ? ["Places API (New) returned 0 places for this area/keyword."] : undefined
        };
      } catch (apiErr) {
        const msg = apiErr?.response?.data?.error?.message || apiErr?.response?.data?.message || apiErr.message;
        debugReasons.push(`Places API (New): ${msg || "request failed"}`);
        if (apiErr?.response?.status === 403 || (msg && (msg.includes("disabled") || msg.includes("has not been used")))) {
          debugReasons.push("Enable 'Places API (New)' in Google Cloud Console: https://console.cloud.google.com/apis/api/places.googleapis.com/overview");
        }
        return {
          center: { lat, lng },
          radius,
          keyword,
          totalFound: 0,
          items: [],
          debugReasons
        };
      }
    }

    const cacheKey = `galleries:v1:${lat},${lng}:${radius}:${keyword.toLowerCase()}:${minRating ?? "none"}`;
    const useCache = !nocache;
    let value;
    let fromCache = false;

    if (useCache) {
      const result = await cached(cacheKey, 12 * 60 * 60 * 1000, fetchGalleries);
      value = result.value;
      fromCache = result.fromCache;
    } else {
      value = await fetchGalleries();
    }

    if (value.items && value.items.length === 0) {
      cache.delete(cacheKey);
    }

    res.json({ ok: true, fromCache, ...value });
  } catch (e) {
    const msg = e?.response?.data?.error?.message || e?.response?.data?.message || e.message || "Unexpected error";
    res.status(500).json({ ok: false, error: msg });
  }
});

/**
 * GET /api/places/autocomplete?input=בנימינה
 */
router.get("/autocomplete", async (req, res) => {
  try {
    const key = requireMapsKey(req, res);
    if (!key) return;

    const input = (req.query.input || "").toString().trim();
    if (!input || input.length < 2) {
      return res.json({ ok: true, predictions: [] });
    }

    const url = "https://maps.googleapis.com/maps/api/place/autocomplete/json";
    const { data } = await axios.get(url, {
      params: {
        input,
        key,
        language: "iw",
        types: "establishment|geocode"
      },
      timeout: 10000
    });

    if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
      return res.status(400).json({ ok: false, error: data.error_message || `Autocomplete failed: ${data.status}` });
    }

    const predictions = (data.predictions || []).map((p) => ({
      placeId: p.place_id,
      description: p.description,
      mainText: p.structured_formatting?.main_text || p.description,
      secondaryText: p.structured_formatting?.secondary_text || ""
    }));

    res.json({ ok: true, predictions });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message || "Unexpected error" });
  }
});

/**
 * GET /api/places/details?placeId=...
 */
router.get("/details", async (req, res) => {
  try {
    const key = requireMapsKey(req, res);
    if (!key) return;

    const placeId = (req.query.placeId || "").toString().trim();
    if (!placeId) return res.status(400).json({ ok: false, error: "placeId is required" });

    const url = "https://maps.googleapis.com/maps/api/place/details/json";
    const { data } = await axios.get(url, {
      params: {
        place_id: placeId,
        fields: "name,formatted_address,website,international_phone_number,url,rating,user_ratings_total",
        key
      },
      timeout: 15000
    });

    if (data.status !== "OK") {
      return res.status(400).json({ ok: false, status: data.status, error: data.error_message || "Details failed" });
    }

    res.json({ ok: true, result: data.result });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message || "Unexpected error" });
  }
});

// ----------------------
// חיפושים שמורים (MongoDB)
// ----------------------
const SavedGallerySearch = require("../models/SavedGallerySearch");

router.get("/saved-searches", async (req, res) => {
  try {
    const list = await SavedGallerySearch.find().sort({ createdAt: -1 }).lean();
    res.json({ ok: true, items: list });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message || "Unexpected error" });
  }
});

router.post("/saved-searches", async (req, res) => {
  try {
    const { address, lat, lng, radius, keyword, minRating } = req.body || {};
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      return res.status(400).json({ ok: false, error: "lat,lng are required numbers" });
    }
    const doc = await SavedGallerySearch.create({
      address: (address || "").toString().trim(),
      lat: latNum,
      lng: lngNum,
      radius: Number(radius) || 10000,
      keyword: (keyword || "contemporary art gallery").toString().trim(),
      minRating: minRating === "" || minRating == null ? null : Number(minRating)
    });
    res.json({ ok: true, item: doc });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message || "Unexpected error" });
  }
});

router.delete("/saved-searches/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await SavedGallerySearch.findByIdAndDelete(id);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message || "Unexpected error" });
  }
});

module.exports = router;
