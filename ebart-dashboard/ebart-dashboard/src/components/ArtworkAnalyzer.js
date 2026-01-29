import React, { useState } from 'react';
import axios from 'axios';
import './ArtworkAnalyzer.css';

const API_BASE = 'http://localhost:5000';

function ArtworkAnalyzer() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState(null);
  
  // Form state
  const [imageUrl, setImageUrl] = useState('');
  const [base64Image, setBase64Image] = useState('');
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');
  const [widthCm, setWidthCm] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [medium, setMedium] = useState('oil on canvas');
  const [artistId, setArtistId] = useState('');

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBase64Image(reader.result);
        setImageUrl(''); // Clear URL if file is uploaded
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!imageUrl && !base64Image) {
      setError('אנא העלה תמונה או הזן URL תמונה');
      return;
    }

    setLoading(true);
    setError('');
    setResults(null);

    try {
      const response = await axios.post(`${API_BASE}/api/analyze-and-price`, {
        imageUrl: imageUrl || undefined,
        base64Image: base64Image || undefined,
        title: title || undefined,
        year: year ? parseInt(year) : undefined,
        widthCm: widthCm ? parseFloat(widthCm) : undefined,
        heightCm: heightCm ? parseFloat(heightCm) : undefined,
        medium: medium || undefined,
        artistId: artistId || undefined
      }, {
        timeout: 60000 // 60 seconds timeout
      });

      setResults(response.data);
    } catch (err) {
      console.error('❌ Analysis error:', err);
      setError(err.response?.data?.error || err.message || 'שגיאה בניתוח היצירה');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    if (!price) return 'לא זמין';
    return new Intl.NumberFormat('he-IL', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  return (
    <div className="artwork-analyzer">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">🔍 ניתוח והערכת מחיר יצירה</h2>
        </div>
        
        <div style={{ padding: '1.5rem' }}>
          <form onSubmit={handleSubmit} className="analyzer-form">
            <div className="form-section">
              <h3>📷 תמונה</h3>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">URL תמונה</label>
                  <input
                    type="url"
                    className="form-input"
                    placeholder="https://example.com/image.jpg"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      if (e.target.value) setBase64Image('');
                    }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">או העלה קובץ</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="form-input"
                  />
                </div>
              </div>
              {base64Image && (
                <div style={{ marginTop: '1rem' }}>
                  <img 
                    src={base64Image} 
                    alt="Preview" 
                    style={{ maxWidth: '300px', maxHeight: '300px', borderRadius: '8px' }}
                  />
                </div>
              )}
            </div>

            <div className="form-section">
              <h3>📝 פרטי יצירה</h3>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">כותרת</label>
                  <input
                    type="text"
                    className="form-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">שנה</label>
                  <input
                    type="number"
                    className="form-input"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">רוחב (ס"מ)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={widthCm}
                    onChange={(e) => setWidthCm(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">גובה (ס"מ)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">טכניקה</label>
                  <input
                    type="text"
                    className="form-input"
                    value={medium}
                    onChange={(e) => setMedium(e.target.value)}
                    placeholder="oil on canvas"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">ID אמן (אופציונלי - לניתוח מחירים)</label>
                <input
                  type="text"
                  className="form-input"
                  value={artistId}
                  onChange={(e) => setArtistId(e.target.value)}
                  placeholder="12345"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || (!imageUrl && !base64Image)}
              style={{ width: '100%', marginTop: '1rem' }}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  מנתח...
                </>
              ) : (
                <>
                  🔍 נתח והערך מחיר
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="sync-status error" style={{ marginTop: '1rem' }}>
              ❌ {error}
            </div>
          )}

          {results && (
            <div className="analysis-results" style={{ marginTop: '2rem' }}>
              {/* Warnings */}
              {results.warnings && results.warnings.length > 0 && (
                <div style={{
                  padding: '1rem',
                  background: '#fff3cd',
                  border: '1px solid #ffc107',
                  borderRadius: '8px',
                  marginBottom: '1rem'
                }}>
                  <strong>⚠️ אזהרות:</strong>
                  <ul style={{ marginTop: '0.5rem' }}>
                    {results.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Visual Analysis */}
              {results.analysis && (
                <div className="result-section">
                  <h3>🎨 ניתוח ויזואלי</h3>
                  <div className="result-grid">
                    <div>
                      <h4>צבעים דומיננטיים</h4>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {results.analysis.dominantColors?.map((color, i) => (
                          <div
                            key={i}
                            style={{
                              width: '50px',
                              height: '50px',
                              background: color.color,
                              borderRadius: '4px',
                              border: '1px solid #ddd'
                            }}
                            title={`Score: ${color.score?.toFixed(2)}`}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4>תגיות</h4>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {results.analysis.labels?.slice(0, 10).map((label, i) => (
                          <span key={i} className="tag">
                            {label.description} ({(label.score * 100).toFixed(0)}%)
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* World Comparables */}
              {(results.worldComps?.met?.length > 0 || results.worldComps?.aic?.length > 0) && (
                <div className="result-section">
                  <h3>🌍 יצירות דומות ממוזיאונים</h3>
                  {results.worldComps.met?.length > 0 && (
                    <div>
                      <h4>Metropolitan Museum of Art ({results.worldComps.met.length})</h4>
                      <div className="comps-grid">
                        {results.worldComps.met.map((art, i) => (
                          <div key={i} className="comp-card">
                            {art.imageUrl && (
                              <img src={art.imageUrl} alt={art.title} style={{ width: '100%', maxHeight: '200px', objectFit: 'cover' }} />
                            )}
                            <div style={{ padding: '0.5rem' }}>
                              <strong>{art.title}</strong>
                              <div>{art.artist}</div>
                              {art.date && <div style={{ fontSize: '0.85rem', color: '#666' }}>{art.date}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {results.worldComps.aic?.length > 0 && (
                    <div style={{ marginTop: '1rem' }}>
                      <h4>Art Institute of Chicago ({results.worldComps.aic.length})</h4>
                      <div className="comps-grid">
                        {results.worldComps.aic.map((art, i) => (
                          <div key={i} className="comp-card">
                            {art.imageUrl && (
                              <img src={art.imageUrl} alt={art.title} style={{ width: '100%', maxHeight: '200px', objectFit: 'cover' }} />
                            )}
                            <div style={{ padding: '0.5rem' }}>
                              <strong>{art.title}</strong>
                              <div>{art.artist}</div>
                              {art.date && <div style={{ fontSize: '0.85rem', color: '#666' }}>{art.date}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Pricing */}
              {results.pricing && (
                <div className="result-section">
                  <h3>💰 הערכת מחיר</h3>
                  
                  {!results.pricing.auction && !results.pricing.suggested && (
                    <div style={{
                      padding: '1rem',
                      background: '#f0f0f0',
                      borderRadius: '8px',
                      textAlign: 'center',
                      color: '#666'
                    }}>
                      <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📊</div>
                      <div>אין נתוני מחיר זמינים</div>
                      <div style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
                        נסה להוסיף את ה-ID של האמן כדי לקבל הערכת מחיר מבוססת על מכירות פומביות
                      </div>
                    </div>
                  )}
                  
                  {results.pricing.auction && (
                    <div>
                      <h4>מכירות פומביות</h4>
                      {results.pricing.auction.fromCache && (
                        <div style={{ 
                          padding: '0.5rem', 
                          background: '#e7f3ff', 
                          borderRadius: '4px', 
                          marginBottom: '0.5rem',
                          fontSize: '0.9rem'
                        }}>
                          💾 נתונים מהמטמון (עודכן: {new Date(results.pricing.auction.lastUpdated).toLocaleString('he-IL')})
                        </div>
                      )}
                      {results.pricing.auction.stats && (
                        <div className="stats-grid">
                          <div className="stat-card">
                            <div className="stat-label">ממוצע</div>
                            <div className="stat-value">{formatPrice(results.pricing.auction.stats.average)}</div>
                          </div>
                          <div className="stat-card">
                            <div className="stat-label">חציון</div>
                            <div className="stat-value">{formatPrice(results.pricing.auction.stats.median)}</div>
                          </div>
                          <div className="stat-card">
                            <div className="stat-label">מינימום</div>
                            <div className="stat-value">{formatPrice(results.pricing.auction.stats.min)}</div>
                          </div>
                          <div className="stat-card">
                            <div className="stat-label">מקסימום</div>
                            <div className="stat-value">{formatPrice(results.pricing.auction.stats.max)}</div>
                          </div>
                        </div>
                      )}
                      <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#666' }}>
                        מבוסס על {results.pricing.auction.stats?.count || 0} רשומות מכירות פומביות
                      </div>
                    </div>
                  )}

                  {results.pricing.suggested && (
                    <div style={{ marginTop: '1rem' }}>
                      <h4>הערכת מחיר מוצע</h4>
                      <div style={{
                        padding: '1rem',
                        background: '#f0f8ff',
                        borderRadius: '8px',
                        border: '2px solid #4CAF50'
                      }}>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#4CAF50' }}>
                          {formatPrice(results.pricing.suggested.range[0])} - {formatPrice(results.pricing.suggested.range[1])}
                        </div>
                        <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#666' }}>
                          ביטחון: {results.pricing.suggested.confidence === 'high' ? 'גבוה' : 
                                   results.pricing.suggested.confidence === 'medium' ? 'בינוני' : 'נמוך'}
                        </div>
                      </div>
                    </div>
                  )}

                  {results.pricing.explainability && Object.keys(results.pricing.explainability).length > 0 && (
                    <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#f9f9f9', borderRadius: '4px', fontSize: '0.9rem' }}>
                      <strong>הסבר:</strong> {results.pricing.explainability.methodology || 'אין נתוני הערכה זמינים'}
                      
                      {results.pricing.explainability.factors && results.pricing.explainability.factors.length > 0 && (
                        <div style={{ marginTop: '0.75rem' }}>
                          <strong>גורמים שנלקחו בחשבון:</strong>
                          <ul style={{ margin: '0.5rem 0', paddingRight: '1.5rem' }}>
                            {results.pricing.explainability.factors.map((factor, i) => (
                              <li key={i}>{factor}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {results.pricing.explainability.recordCount > 0 && (
                        <div style={{ marginTop: '0.5rem', color: '#666' }}>
                          מבוסס על {results.pricing.explainability.recordCount} רשומות מכירות היסטוריות
                        </div>
                      )}
                      
                      {results.pricing.explainability.priceRange && (
                        <div style={{ marginTop: '0.5rem', color: '#666' }}>
                          טווח מחירים היסטורי: {formatPrice(results.pricing.explainability.priceRange[0])} - {formatPrice(results.pricing.explainability.priceRange[1])}
                        </div>
                      )}
                      
                      {results.pricing.explainability.source && (
                        <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#999' }}>
                          מקור: {results.pricing.explainability.source}
                        </div>
                      )}
                      
                      {results.pricing.explainability.disclaimer && (
                        <div style={{ marginTop: '0.5rem', padding: '0.5rem', background: '#fff3cd', borderRadius: '4px', fontSize: '0.85rem', color: '#856404' }}>
                          ⚠️ {results.pricing.explainability.disclaimer}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ArtworkAnalyzer;
