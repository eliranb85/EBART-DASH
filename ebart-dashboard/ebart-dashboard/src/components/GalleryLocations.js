import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  geocodeAddress,
  getGalleriesNearby,
  getPlaceDetails,
  getAutocompleteSuggestions,
  getSavedSearches,
  saveSearch,
  deleteSavedSearch
} from '../services/placesService';
import './GalleryLocations.css';

const AUTOCOMPLETE_DEBOUNCE_MS = 300;

function GalleryLocations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [address, setAddress] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [radiusKm, setRadiusKm] = useState(10);
  const [keyword, setKeyword] = useState('contemporary art gallery');
  const [minRating, setMinRating] = useState('');

  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const addressWrapRef = useRef(null);
  const addressInputRef = useRef(null);
  const selectingSuggestionRef = useRef(false);

  const [galleriesResult, setGalleriesResult] = useState(null);
  const [detailsPlace, setDetailsPlace] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [savedSearches, setSavedSearches] = useState([]);
  const [savingSearch, setSavingSearch] = useState(false);

  const fetchSavedSearches = useCallback(async () => {
    try {
      const items = await getSavedSearches();
      setSavedSearches(items);
    } catch (err) {
      console.error('Failed to load saved searches:', err);
    }
  }, []);

  useEffect(() => {
    fetchSavedSearches();
  }, [fetchSavedSearches]);

  useEffect(() => {
    if (!address.trim() || address.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const t = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const list = await getAutocompleteSuggestions(address);
        setSuggestions(list);
        setShowSuggestions(list.length > 0);
      } catch (err) {
        setSuggestions([]);
      } finally {
        setLoadingSuggestions(false);
      }
    }, AUTOCOMPLETE_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [address]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (addressWrapRef.current && !addressWrapRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchGalleries = async (e, bypassCache = false) => {
    e.preventDefault();
    const searchAddress = (addressInputRef.current?.value ?? address).toString().trim();
    if (!searchAddress) {
      setError('נא להזין כתובת לחיפוש');
      return;
    }
    setAddress(searchAddress);

    setLoading(true);
    setError('');
    setSuccess('');
    setGalleriesResult(null);
    let latitude;
    let longitude;
    try {
      const { location } = await geocodeAddress(searchAddress);
      const loc = location || {};
      latitude = Number(loc.lat ?? loc.latitude);
      longitude = Number(loc.lng ?? loc.longitude);
      setLat(String(loc.lat ?? loc.latitude ?? ''));
      setLng(String(loc.lng ?? loc.longitude ?? ''));
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'שגיאה בהמרת כתובת – נא לבדוק את הכתובת');
      setLoading(false);
      return;
    }

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setError('לא נמצא מיקום לכתובת שהזנת');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    setGalleriesResult(null);
    try {
      const radiusMeters = (Number(radiusKm) || 10) * 1000;
      const query = (keyword.trim() || 'contemporary art gallery');
      const result = await getGalleriesNearby({
        lat: latitude,
        lng: longitude,
        radius: radiusMeters,
        keyword: query,
        minRating: minRating === '' ? undefined : Number(minRating),
        nocache: true
      });
      setGalleriesResult(result);
      const expanded = result.expandedRadiusUsedKm ? ` (חיפוש הורחב ל־${result.expandedRadiusUsedKm} ק"מ)` : '';
      setSuccess(
        result.fromCache
          ? `נמצאו ${result.items.length} גלריות (ממטמון)${expanded}`
          : `נמצאו ${result.items.length} גלריות באזור${expanded}`
      );
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'שגיאה בחיפוש גלריות');
    } finally {
      setLoading(false);
    }
  };

  const openDetails = async (placeId) => {
    setDetailsPlace(null);
    setDetailsLoading(true);
    try {
      const result = await getPlaceDetails(placeId);
      setDetailsPlace(result);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'שגיאה בטעינת פרטים');
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDetails = () => setDetailsPlace(null);

  const handleSaveSearch = async () => {
    const saveAddress = address.trim();
    if (!saveAddress) {
      setError('נא להזין כתובת לפני שמירה');
      return;
    }
    let latitude = Number(lat);
    let longitude = Number(lng);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setSavingSearch(true);
      setError('');
      try {
        const { location } = await geocodeAddress(saveAddress);
        const loc = location || {};
        latitude = Number(loc.lat ?? loc.latitude);
        longitude = Number(loc.lng ?? loc.longitude);
        setLat(String(loc.lat ?? loc.latitude ?? ''));
        setLng(String(loc.lng ?? loc.longitude ?? ''));
      } catch (err) {
        setError(err.response?.data?.error || err.message || 'שגיאה בהמרת כתובת');
        setSavingSearch(false);
        return;
      }
    }
    setSavingSearch(true);
    setError('');
    setSuccess('');
    try {
      await saveSearch({
        address: saveAddress,
        lat: latitude,
        lng: longitude,
        radius: (Number(radiusKm) || 10) * 1000,
        keyword: keyword.trim() || 'contemporary art gallery',
        minRating: minRating === '' ? undefined : Number(minRating)
      });
      setSuccess('החיפוש נשמר בהצלחה');
      fetchSavedSearches();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'שגיאה בשמירת החיפוש');
    } finally {
      setSavingSearch(false);
    }
  };

  const loadSavedSearch = (item) => {
    setAddress(item.address || '');
    setLat(item.lat);
    setLng(item.lng);
    setRadiusKm(item.radius != null ? item.radius / 1000 : 10);
    setKeyword(item.keyword || 'contemporary art gallery');
    setMinRating(item.minRating != null ? item.minRating : '');
    setShowSuggestions(false);
    setSuccess('החיפוש נטען. לחץ "חפש גלריות" להרצה.');
  };

  const handleDeleteSaved = async (id) => {
    if (!window.confirm('למחוק את החיפוש השמור?')) return;
    try {
      await deleteSavedSearch(id);
      fetchSavedSearches();
      setSuccess('החיפוש נמחק');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'שגיאה במחיקה');
    }
  };

  const onSelectSuggestion = async (pred) => {
    const chosenAddress = pred.description;
    selectingSuggestionRef.current = true;
    setAddress(chosenAddress);
    setSuggestions([]);
    setShowSuggestions(false);
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await geocodeAddress(chosenAddress);
      const loc = res?.location;
      const latVal = loc?.lat ?? loc?.latitude;
      const lngVal = loc?.lng ?? loc?.longitude;
      if (latVal != null && lngVal != null) {
        setLat(String(latVal));
        setLng(String(lngVal));
      }
    } catch (err) {
      setLat('');
      setLng('');
      setError(err.response?.data?.error || err.message || 'לא הצלחנו להמיר את המיקום לקואורדינטות');
    } finally {
      selectingSuggestionRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="gallery-locations">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">📍 מיקומי גלריות</h2>
        </div>

        <div style={{ padding: '1.5rem' }}>
          <div style={{
            marginBottom: '1.5rem',
            padding: '1rem',
            background: 'var(--bg-hover)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.9rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>ℹ️</span>
              <div>
                <strong style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                  חיפוש גלריות לפי מיקום (Google Maps)
                </strong>
                <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                  הזן כתובת (עיר, רחוב או אזור) ולחץ "חפש גלריות" – החיפוש מתבסס רק על מה שאתה כותב. דורש <code>GOOGLE_MAPS_API_KEY</code> ב-.env של השרת.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSearchGalleries} className="gallery-locations-form">
            <div className="form-row" style={{ flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
              <div className="form-group" style={{ flex: '1 1 280px', minWidth: '200px' }} ref={addressWrapRef}>
                <label className="form-label">כתובת לחיפוש</label>
                <div className="gallery-address-wrap">
                  <input
                    ref={addressInputRef}
                    className="form-input"
                    type="text"
                    placeholder="לדוגמה: חיפה, תל אביב, בנימינה"
                    value={address}
                    onChange={(e) => {
                      if (selectingSuggestionRef.current) {
                        selectingSuggestionRef.current = false;
                        setAddress(e.target.value);
                        return;
                      }
                      setAddress(e.target.value);
                      setLat('');
                      setLng('');
                    }}
                    onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                    autoComplete="off"
                  />
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="gallery-autocomplete-dropdown">
                      {loadingSuggestions ? (
                        <div className="gallery-autocomplete-item">טוען...</div>
                      ) : (
                        suggestions.map((p) => (
                          <div
                            key={p.placeId}
                            className="gallery-autocomplete-item"
                            onClick={() => onSelectSuggestion(p)}
                            onMouseDown={(e) => e.preventDefault()}
                          >
                            <strong>{p.mainText}</strong>
                            {p.secondaryText && <span>{p.secondaryText}</span>}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="form-group" style={{ flex: '0 0 auto' }}>
                <label className="form-label">רדיוס (ק"מ)</label>
                <input className="form-input" type="number" min={1} max={500} step={1} value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value) || 10)} style={{ width: '5rem' }} />
              </div>
              <div className="form-group" style={{ flex: '1 1 180px', minWidth: '140px' }}>
                <label className="form-label">מילת מפתח</label>
                <input className="form-input" type="text" placeholder="contemporary art gallery" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
              </div>
              <div className="form-group" style={{ flex: '0 0 auto' }}>
                <label className="form-label">דירוג מינ׳ (אופציונלי)</label>
                <input className="form-input" type="number" min={0} max={5} step={0.5} placeholder="ללא" value={minRating} onChange={(e) => setMinRating(e.target.value)} style={{ width: '4rem' }} />
              </div>
              <div className="form-group" style={{ flex: '0 0 auto', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'מחפש...' : '📍 חפש גלריות'}
                </button>
                <button type="button" className="btn btn-secondary" disabled={loading} onClick={(e) => handleSearchGalleries(e, true)} title="רענן חיפוש בלי מטמון">
                  🔄 רענן
                </button>
                <button type="button" className="btn btn-secondary" disabled={savingSearch || !address.trim()} onClick={handleSaveSearch} title="שמור את החיפוש הנוכחי">
                  {savingSearch ? 'שומר...' : '💾 שמור חיפוש'}
                </button>
              </div>
            </div>
          </form>

          {error && <div className="gallery-locations-error">{error}</div>}
          {success && <div className="gallery-locations-success">{success}</div>}

          <div className="gallery-saved-section">
            <h3>📋 חיפושים שמורים</h3>
            {savedSearches.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>אין חיפושים שמורים. הזן מיקום ולחץ "שמור חיפוש".</p>
            ) : (
              <div className="table-wrapper">
                <table className="gallery-saved-table">
                  <thead>
                    <tr>
                      <th>כתובת / מיקום</th>
                      <th>רדיוס</th>
                      <th>מילת מפתח</th>
                      <th>תאריך</th>
                      <th>פעולות</th>
                    </tr>
                  </thead>
                  <tbody>
                    {savedSearches.map((item) => (
                      <tr key={item._id}>
                        <td>{item.address || `${item.lat?.toFixed(4)}, ${item.lng?.toFixed(4)}`}</td>
                        <td>{item.radius ? `${(item.radius / 1000).toFixed(1)} ק"מ` : '-'}</td>
                        <td>{item.keyword || '-'}</td>
                        <td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString('he-IL') : '-'}</td>
                        <td>
                          <div className="gallery-saved-actions">
                            <button type="button" className="btn btn-secondary" onClick={() => loadSavedSearch(item)}>טען</button>
                            <button type="button" className="btn btn-secondary" onClick={() => handleDeleteSaved(item._id)}>מחק</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {galleriesResult && (
            <div className="gallery-locations-results">
              {galleriesResult.items && galleriesResult.items.length > 0 ? (
                <>
                  <h3>
                    גלריות באזור
                    {galleriesResult.fromCache && <span className="gallery-locations-cache-badge">ממטמון</span>}
                    {galleriesResult.expandedRadiusUsedKm && <span className="gallery-locations-cache-badge">חיפוש הורחב ל־{galleriesResult.expandedRadiusUsedKm} ק"מ</span>}
                  </h3>
                  <div className="gallery-cards">
                    {galleriesResult.items.map((g) => (
                      <div key={g.placeId} className="gallery-card">
                        {g.photoUrl && <img src={g.photoUrl} alt={g.name} className="gallery-card-photo" />}
                        <div className="gallery-card-body">
                          <div className="gallery-card-name">{g.name}</div>
                          {g.address && <div className="gallery-card-address">{g.address}</div>}
                          {(g.rating != null || g.ratingsCount != null) && (
                            <div className="gallery-card-rating">
                              {g.rating != null && `⭐ ${g.rating}`}
                              {g.ratingsCount != null && ` (${g.ratingsCount} דירוגים)`}
                            </div>
                          )}
                          <div className="gallery-card-actions">
                            <a href={g.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">מפה</a>
                            <button type="button" className="btn btn-secondary" onClick={() => openDetails(g.placeId)}>פרטים</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="gallery-locations-zero-tip">
                  <p><strong>לא נמצאו גלריות ברדיוס שבחרת.</strong></p>
                  {galleriesResult.debugReasons && galleriesResult.debugReasons.some((r) =>
                    r.includes('Places API (New)') && (r.includes('disabled') || r.includes('has not been used'))
                  ) && (
                    <div className="gallery-locations-enable-box">
                      <p><strong>כדי לקבל תוצאות גלריות – הפער את Places API (New)</strong></p>
                      <p>ה-API עדיין לא מופעל בפרויקט Google Cloud. לחץ על הקישור למטה, בחר Enable / הפעל, ואחרי דקה־שתיים נסה שוב "רענן (ללא מטמון)".</p>
                      <a href="https://console.cloud.google.com/apis/api/places.googleapis.com/overview" target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ display: 'inline-block', marginTop: '0.5rem' }}>
                        🔗 הפער Places API (New) ב-Google Cloud
                      </a>
                    </div>
                  )}
                  {(!galleriesResult.debugReasons || !galleriesResult.debugReasons.some((r) =>
                    r.includes('Places API (New)') && (r.includes('disabled') || r.includes('has not been used'))
                  )) && (
                    <p>נסה להרחיב את הרדיוס (למשל 50 או 100 ק"מ) או ללחוץ "רענן (ללא מטמון)" לחיפוש מחדש.</p>
                  )}
                  {galleriesResult.debugReasons && galleriesResult.debugReasons.length > 0 && (
                    <details style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <summary>פרטי תגובת Google (לאבחון)</summary>
                      <ul style={{ margin: '0.5rem 0 0 1rem', padding: 0 }}>
                        {galleriesResult.debugReasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                      <p style={{ marginTop: '0.5rem', marginBottom: 0 }}>
                        אם מופיע REQUEST_DENIED – הפער את &quot;Places API&quot; או &quot;Places API (New)&quot; ב-Google Cloud Console והפעל חיוב אם נדרש.
                      </p>
                    </details>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {detailsLoading && (
        <div className="gallery-details-modal">
          <div className="gallery-details-content"><p>טוען פרטים...</p></div>
        </div>
      )}

      {detailsPlace && !detailsLoading && (
        <div className="gallery-details-modal" onClick={closeDetails}>
          <div className="gallery-details-content" onClick={(e) => e.stopPropagation()}>
            <h4>{detailsPlace.name}</h4>
            {detailsPlace.formatted_address && <p><strong>כתובת:</strong> {detailsPlace.formatted_address}</p>}
            {detailsPlace.international_phone_number && <p><strong>טלפון:</strong> <a href={`tel:${detailsPlace.international_phone_number}`}>{detailsPlace.international_phone_number}</a></p>}
            {detailsPlace.website && <p><strong>אתר:</strong> <a href={detailsPlace.website} target="_blank" rel="noopener noreferrer">{detailsPlace.website}</a></p>}
            {detailsPlace.url && <p><strong>Google Maps:</strong> <a href={detailsPlace.url} target="_blank" rel="noopener noreferrer">קישור</a></p>}
            {(detailsPlace.rating != null || detailsPlace.user_ratings_total != null) && (
              <p><strong>דירוג:</strong> {detailsPlace.rating != null && `⭐ ${detailsPlace.rating}`} {detailsPlace.user_ratings_total != null && ` (${detailsPlace.user_ratings_total} דירוגים)`}</p>
            )}
            <button type="button" className="btn btn-secondary" onClick={closeDetails} style={{ marginTop: '1rem' }}>סגור</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default GalleryLocations;
