import React, { useState } from 'react';
import { searchMuseumArtworks, getArtistInfo, getMovementInfo } from '../services/museumSearchService';
import './MuseumSearch.css';

function MuseumSearch() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [results, setResults] = useState(null);
  const [artistInfo, setArtistInfo] = useState(null);
  const [movementInfo, setMovementInfo] = useState(null);
  
  // Search form state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLimit, setSearchLimit] = useState(20);
  const [searchType, setSearchType] = useState('artworks'); // 'artworks', 'artist', 'movement'

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!searchQuery.trim()) {
      setError('אנא הזן שאילתת חיפוש');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setResults(null);
    setArtistInfo(null);
    setMovementInfo(null);

    try {
      if (searchType === 'artworks') {
        const data = await searchMuseumArtworks({
          q: searchQuery,
          limit: searchLimit
        });
        setResults(data);
        setSuccess(`נמצאו ${data.total} יצירות ב-${data.providers.filter(p => p.count > 0).length} מוזיאונים`);
      } else if (searchType === 'artist') {
        const info = await getArtistInfo(searchQuery);
        if (info) {
          setArtistInfo(info);
          setSuccess('מידע על האמן נמצא');
        } else {
          setError('לא נמצא מידע על האמן');
        }
      } else if (searchType === 'movement') {
        const info = await getMovementInfo(searchQuery);
        if (info) {
          setMovementInfo(info);
          setSuccess('מידע על התנועה נמצא');
        } else {
          setError('לא נמצא מידע על התנועה');
        }
      }
    } catch (err) {
      console.error('❌ Search error:', err);
      setError(err.message || 'שגיאה בחיפוש. אנא נסה שוב.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="museum-search">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">🏛️ חיפוש במוזיאונים חינמיים</h2>
        </div>
        
        <div style={{ padding: '1.5rem' }}>
          {/* Info Box */}
          <div style={{
            marginBottom: '1.5rem',
            padding: '1rem',
            background: '#e7f3ff',
            border: '1px solid #4a90e2',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.9rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>ℹ️</span>
              <div>
                <strong style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                  חיפוש חינמי ללא רישום
                </strong>
                <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                  חיפוש ב-<strong>Metropolitan Museum</strong>, <strong>Art Institute of Chicago</strong>, 
                  <strong> Cleveland Museum of Art</strong> ו-<strong>Wikipedia</strong> - כולם חינמיים לחלוטין!
                </p>
              </div>
            </div>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="museum-search-form">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">🔍 סוג חיפוש</label>
                <select
                  className="form-select"
                  value={searchType}
                  onChange={(e) => setSearchType(e.target.value)}
                >
                  <option value="artworks">יצירות אמנות</option>
                  <option value="artist">מידע על אמן</option>
                  <option value="movement">מידע על תנועה אמנותית</option>
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">
                  {searchType === 'artworks' ? '🔍 חיפוש יצירות' : 
                   searchType === 'artist' ? '👤 שם אמן' : 
                   '🎨 שם תנועה'}
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder={
                    searchType === 'artworks' ? 'לדוגמה: Picasso, landscape, oil painting' :
                    searchType === 'artist' ? 'לדוגמה: Pablo Picasso' :
                    'לדוגמה: Impressionism, Cubism'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  required
                />
              </div>
              
              {searchType === 'artworks' && (
                <div className="form-group">
                  <label className="form-label">📊 מספר תוצאות</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="100"
                    value={searchLimit}
                    onChange={(e) => setSearchLimit(parseInt(e.target.value) || 20)}
                  />
                </div>
              )}
              
              <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading || !searchQuery.trim()}
                  style={{ width: '100%' }}
                >
                  {loading ? (
                    <>
                      <span className="spinner"></span>
                      מחפש...
                    </>
                  ) : (
                    <>
                      🔍 חפש
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Messages */}
          {error && (
            <div className="sync-status error" style={{ marginTop: '1rem' }}>
              ❌ {error}
            </div>
          )}
          
          {success && (
            <div className="sync-status success" style={{ marginTop: '1rem' }}>
              ✅ {success}
            </div>
          )}

          {/* Artist Info */}
          {artistInfo && (
            <div className="museum-results" style={{ marginTop: '2rem' }}>
              <h3>👤 מידע על אמן: {artistInfo.name}</h3>
              <div className="info-card">
                {artistInfo.thumbnail && (
                  <img 
                    src={artistInfo.thumbnail} 
                    alt={artistInfo.name}
                    style={{ maxWidth: '200px', borderRadius: '8px', marginBottom: '1rem' }}
                  />
                )}
                <div>
                  <p><strong>תיאור:</strong> {artistInfo.description}</p>
                  {artistInfo.birthDate && (
                    <p><strong>תאריך לידה:</strong> {artistInfo.birthDate}</p>
                  )}
                  {artistInfo.deathDate && (
                    <p><strong>תאריך פטירה:</strong> {artistInfo.deathDate}</p>
                  )}
                  {artistInfo.extract && (
                    <div style={{ marginTop: '1rem' }}>
                      <strong>מידע נוסף:</strong>
                      <p style={{ lineHeight: '1.6', color: 'var(--text-secondary)' }}>
                        {artistInfo.extract.substring(0, 500)}...
                      </p>
                    </div>
                  )}
                  {artistInfo.url && (
                    <a 
                      href={artistInfo.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      style={{ color: 'var(--accent-color)', textDecoration: 'underline' }}
                    >
                      קרא עוד ב-Wikipedia →
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Movement Info */}
          {movementInfo && (
            <div className="museum-results" style={{ marginTop: '2rem' }}>
              <h3>🎨 מידע על תנועה: {movementInfo.name}</h3>
              <div className="info-card">
                {movementInfo.thumbnail && (
                  <img 
                    src={movementInfo.thumbnail} 
                    alt={movementInfo.name}
                    style={{ maxWidth: '200px', borderRadius: '8px', marginBottom: '1rem' }}
                  />
                )}
                <div>
                  <p><strong>תיאור:</strong> {movementInfo.description}</p>
                  {movementInfo.extract && (
                    <div style={{ marginTop: '1rem' }}>
                      <strong>מידע נוסף:</strong>
                      <p style={{ lineHeight: '1.6', color: 'var(--text-secondary)' }}>
                        {movementInfo.extract.substring(0, 500)}...
                      </p>
                    </div>
                  )}
                  {movementInfo.url && (
                    <a 
                      href={movementInfo.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      style={{ color: 'var(--accent-color)', textDecoration: 'underline' }}
                    >
                      קרא עוד ב-Wikipedia →
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Artworks Results */}
          {results && results.total > 0 && (
            <div className="museum-results" style={{ marginTop: '2rem' }}>
              <h3>תוצאות חיפוש ({results.total} יצירות)</h3>
              
              {/* Providers Summary */}
              <div style={{
                display: 'flex',
                gap: '1rem',
                marginBottom: '1.5rem',
                flexWrap: 'wrap'
              }}>
                {results.providers.map((provider, idx) => (
                  <div 
                    key={idx}
                    style={{
                      padding: '0.75rem 1rem',
                      background: provider.count > 0 ? '#e7f3ff' : '#f0f0f0',
                      borderRadius: '8px',
                      border: `1px solid ${provider.count > 0 ? '#4a90e2' : '#ddd'}`,
                      fontSize: '0.9rem'
                    }}
                  >
                    <strong>{provider.name}:</strong> {provider.count} יצירות
                  </div>
                ))}
              </div>

              {/* Metropolitan Museum Results */}
              {results.met.length > 0 && (
                <div style={{ marginBottom: '2rem' }}>
                  <h4>🏛️ Metropolitan Museum of Art ({results.met.length})</h4>
                  <div className="comps-grid">
                    {results.met.map((art, i) => (
                      <div key={i} className="comp-card">
                        {art.imageUrl && (
                          <img 
                            src={art.imageUrl} 
                            alt={art.title} 
                            style={{ width: '100%', maxHeight: '200px', objectFit: 'cover' }} 
                          />
                        )}
                        <div style={{ padding: '0.75rem' }}>
                          <strong>{art.title}</strong>
                          <div>{art.artist}</div>
                          {art.date && <div style={{ fontSize: '0.85rem', color: '#666' }}>{art.date}</div>}
                          {art.medium && <div style={{ fontSize: '0.85rem', color: '#666' }}>{art.medium}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Art Institute Results */}
              {results.aic.length > 0 && (
                <div style={{ marginBottom: '2rem' }}>
                  <h4>🎭 Art Institute of Chicago ({results.aic.length})</h4>
                  <div className="comps-grid">
                    {results.aic.map((art, i) => (
                      <div key={i} className="comp-card">
                        {art.imageUrl && (
                          <img 
                            src={art.imageUrl} 
                            alt={art.title} 
                            style={{ width: '100%', maxHeight: '200px', objectFit: 'cover' }} 
                          />
                        )}
                        <div style={{ padding: '0.75rem' }}>
                          <strong>{art.title}</strong>
                          <div>{art.artist}</div>
                          {art.date && <div style={{ fontSize: '0.85rem', color: '#666' }}>{art.date}</div>}
                          {art.medium && <div style={{ fontSize: '0.85rem', color: '#666' }}>{art.medium}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cleveland Museum Results */}
              {results.cleveland.length > 0 && (
                <div style={{ marginBottom: '2rem' }}>
                  <h4>🎨 Cleveland Museum of Art ({results.cleveland.length})</h4>
                  <div className="comps-grid">
                    {results.cleveland.map((art, i) => (
                      <div key={i} className="comp-card">
                        {art.imageUrl && (
                          <img 
                            src={art.imageUrl} 
                            alt={art.title} 
                            style={{ width: '100%', maxHeight: '200px', objectFit: 'cover' }} 
                          />
                        )}
                        <div style={{ padding: '0.75rem' }}>
                          <strong>{art.title}</strong>
                          <div>{art.artist}</div>
                          {art.date && <div style={{ fontSize: '0.85rem', color: '#666' }}>{art.date}</div>}
                          {art.medium && <div style={{ fontSize: '0.85rem', color: '#666' }}>{art.medium}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!loading && !results && !artistInfo && !movementInfo && !error && (
            <div className="empty-state" style={{ marginTop: '2rem' }}>
              <div className="empty-state-icon">🔍</div>
              <div className="empty-state-text">הזן שאילתת חיפוש כדי להתחיל</div>
              <div className="empty-state-subtext">חפש יצירות, אמנים או תנועות אמנותיות</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MuseumSearch;
