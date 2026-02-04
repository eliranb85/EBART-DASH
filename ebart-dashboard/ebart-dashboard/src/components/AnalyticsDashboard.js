import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000';

function AnalyticsDashboard() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [activeView, setActiveView] = useState('stats');
  
  // נתונים
  const [generalStats, setGeneralStats] = useState(null);
  const [topArtworks, setTopArtworks] = useState([]);
  const [viewTime, setViewTime] = useState([]);
  const [shares, setShares] = useState(null);
  const [selectedArtworkId, setSelectedArtworkId] = useState('');
  const [artworkStats, setArtworkStats] = useState(null);
  
  // פילטרים
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [platform, setPlatform] = useState('facebook');
  const [topLimit, setTopLimit] = useState(10);

  // טעינת סטטיסטיקות כלליות
  const fetchGeneralStats = async () => {
    try {
      setLoading(true);
      setMessage('');
      console.log('📥 טוען סטטיסטיקות כלליות מהמערכת המקומית...');
      const response = await axios.get(`${API_BASE}/api/local-analytics/stats`);
      console.log('📊 נתונים שהתקבלו:', response.data);
      console.log('📊 סוג הנתונים:', typeof response.data);
      console.log('📊 מפתחות:', Object.keys(response.data || {}));
      // טיפול ב-wrapper של success/data
      const data = response.data?.data || response.data;
      console.log('📊 נתונים מעובדים:', data);
      setGeneralStats(data);
      setMessage('✅ נתונים נטענו בהצלחה מהמערכת המקומית');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('❌ שגיאה בטעינת סטטיסטיקות:', err);
      console.error('📋 פרטי שגיאה:', err.response?.data);
      setMessage('❌ שגיאה בטעינת סטטיסטיקות: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  // טעינת יצירות הכי נצפות
  const fetchTopArtworks = async () => {
    try {
      setLoading(true);
      setMessage('');
      console.log('📥 טוען יצירות הכי נצפות מהמערכת המקומית...');
      const response = await axios.get(`${API_BASE}/api/local-analytics/top/view-time?limit=${topLimit}`);
      console.log('📊 נתונים שהתקבלו (top artworks):', response.data);
      // טיפול ב-wrapper של success/data או מערך ישיר
      let artworks = [];
      if (response.data?.data && Array.isArray(response.data.data)) {
        artworks = response.data.data;
      } else if (Array.isArray(response.data)) {
        artworks = response.data;
      } else if (response.data?.artworks && Array.isArray(response.data.artworks)) {
        artworks = response.data.artworks;
      }
      console.log('📊 יצירות מעובדות:', artworks);
      // מיון לפי מספר צפיות (views) - מהגבוה לנמוך
      artworks = artworks.sort((a, b) => {
        const viewsA = parseInt(a.views || a.total_views || 0);
        const viewsB = parseInt(b.views || b.total_views || 0);
        return viewsB - viewsA;
      });
      setTopArtworks(artworks);
      setMessage('✅ נתונים נטענו בהצלחה מהמערכת המקומית');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('❌ שגיאה בטעינת יצירות נצפות:', err);
      console.error('📋 פרטי שגיאה:', err.response?.data);
      setMessage('❌ שגיאה בטעינת יצירות נצפות: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  // טעינת נתוני זמן צפייה
  const fetchViewTime = async () => {
    try {
      setLoading(true);
      setMessage('');
      let url = `${API_BASE}/api/local-analytics/view-time`;
      const params = {};
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      
      console.log('📥 טוען נתוני זמן צפייה מהמערכת המקומית...');
      const response = await axios.get(url, { params });
      // טיפול ב-wrapper של success/data או מערך ישיר
      const data = response.data?.data || (Array.isArray(response.data) ? response.data : []);
      setViewTime(Array.isArray(data) ? data : []);
      setMessage('✅ נתונים נטענו בהצלחה מהמערכת המקומית');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('❌ שגיאה בטעינת זמן צפייה:', err);
      setMessage('❌ שגיאה בטעינת זמן צפייה: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  // טעינת שיתופים
  const fetchShares = async () => {
    try {
      setLoading(true);
      setMessage('');
      console.log('📥 טוען נתוני שיתופים מהמערכת המקומית...');
      const response = await axios.get(`${API_BASE}/api/local-analytics/shares?platform=${platform}`);
      // טיפול ב-wrapper של success/data
      const data = response.data?.data || response.data;
      setShares(data);
      setMessage('✅ נתונים נטענו בהצלחה מהמערכת המקומית');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('❌ שגיאה בטעינת שיתופים:', err);
      setMessage('❌ שגיאה בטעינת שיתופים: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  // טעינת נתוני יצירה ספציפית
  const fetchArtworkStats = async (id) => {
    if (!id) return;
    try {
      setLoading(true);
      setMessage('');
      console.log('📥 טוען נתוני יצירה מהמערכת המקומית...');
      const response = await axios.get(`${API_BASE}/api/local-analytics/artwork/${id}`);
      setArtworkStats(response.data);
      setMessage('✅ נתונים נטענו בהצלחה מהמערכת המקומית');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('שגיאה בטעינת נתוני יצירה:', err);
      setMessage('❌ שגיאה בטעינת נתוני יצירה: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  // טעינה אוטומטית לפי ה-view הנבחר
  useEffect(() => {
    if (activeView === 'stats') {
      fetchGeneralStats();
    } else if (activeView === 'top') {
      fetchTopArtworks();
    } else if (activeView === 'view-time') {
      fetchViewTime();
    } else if (activeView === 'shares') {
      fetchShares();
    }
  }, [activeView, topLimit, platform]);

  const formatTime = (seconds) => {
    if (!seconds) return '0 שניות';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours} שעות ${minutes} דקות`;
    } else if (minutes > 0) {
      return `${minutes} דקות ${secs} שניות`;
    } else {
      return `${secs} שניות`;
    }
  };

  // פונקציה עזר להצגת ערך
  const renderValue = (val, isLarge = false) => {
    if (val === null || val === undefined) return '—';
    if (typeof val === 'number') {
      // אם זה זמן בשניות, נציג אותו בפורמט זמן
      if (val > 86400) {
        const days = Math.floor(val / 86400);
        const hours = Math.floor((val % 86400) / 3600);
        const minutes = Math.floor((val % 3600) / 60);
        return `${days} ימים ${hours} שעות ${minutes} דקות`;
      } else if (val > 3600) {
        const hours = Math.floor(val / 3600);
        const minutes = Math.floor((val % 3600) / 60);
        return `${hours} שעות ${minutes} דקות`;
      } else if (val > 60) {
        const minutes = Math.floor(val / 60);
        const seconds = val % 60;
        return `${minutes} דקות ${seconds} שניות`;
      }
      return val.toLocaleString();
    }
    if (val instanceof Date) return new Date(val).toLocaleDateString('he-IL');
    if (Array.isArray(val)) return `${val.length} פריטים`;
    if (typeof val === 'boolean') return val ? 'כן' : 'לא';
    return String(val);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ margin: 0 }}>📊 Analytics Dashboard</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className={`btn ${activeView === 'stats' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveView('stats')}
          >
            📈 סטטיסטיקות כלליות
          </button>
          <button 
            className={`btn ${activeView === 'top' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveView('top')}
          >
            🏆 הכי נצפות
          </button>
          <button 
            className={`btn ${activeView === 'view-time' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveView('view-time')}
          >
            ⏱️ זמן צפייה
          </button>
          <button 
            className={`btn ${activeView === 'shares' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveView('shares')}
          >
            📤 שיתופים
          </button>
          <button 
            className={`btn ${activeView === 'artwork' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveView('artwork')}
          >
            🖼️ יצירה ספציפית
          </button>
        </div>
      </div>

      {message && (
        <div className={`sync-status ${message.includes('✅') ? 'success' : 'error'}`} style={{ marginBottom: '1rem' }}>
          {message}
        </div>
      )}

      {/* סטטיסטיקות כלליות */}
      {activeView === 'stats' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">📈 סטטיסטיקות כלליות</h3>
            <button className="btn btn-primary" onClick={fetchGeneralStats} disabled={loading}>
              {loading ? 'טוען...' : '🔄 רענן'}
            </button>
          </div>
          {loading && !generalStats ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div className="spinner"></div>
              <p>טוען נתונים...</p>
            </div>
          ) : generalStats ? (
            <div>
              {/* הצגת נתונים פשוטים */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                {Object.entries(generalStats).map(([key, value]) => {
                  // דלג על אובייקטים - נציג אותם בנפרד
                  if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
                    return null;
                  }
                  return (
                    <div key={key} style={{ padding: '1.5rem', background: 'linear-gradient(135deg, #4A5568 0%, #5A6C7D 100%)', borderRadius: '8px', color: 'white', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                      <div style={{ fontSize: '0.85rem', opacity: 0.9, marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                        {key.replace(/_/g, ' ')}
                      </div>
                      <div style={{ fontSize: '2rem', fontWeight: '700' }}>
                        {renderValue(value, true)}
                      </div>
                    </div>
                  );
                }).filter(Boolean)}
              </div>
              
              {/* הצגת אובייקטים מקוננים */}
              {Object.entries(generalStats).map(([key, value]) => {
                if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
                  // טיפול מיוחד לשדות ספציפיים
                  if (key === 'shares_by_platform' && typeof value === 'object') {
                    return (
                      <div key={key} style={{ marginBottom: '2rem' }}>
                        <h4 style={{ marginBottom: '1rem', color: '#333', fontSize: '1.2rem', fontWeight: '600' }}>
                          📱 שיתופים לפי פלטפורמה
                        </h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                          {Object.entries(value).map(([platform, count]) => (
                            <div key={platform} style={{ padding: '1.5rem', background: '#F5E6D3', borderRadius: '8px', border: '2px solid #E8D5C0' }}>
                              <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem', textTransform: 'capitalize' }}>
                                {platform}
                              </div>
                              <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#4A5568' }}>
                                {typeof count === 'number' ? count.toLocaleString() : String(count || '0')}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  
                  if (key === 'view_time' && typeof value === 'object') {
                    return (
                      <div key={key} style={{ marginBottom: '2rem' }}>
                        <h4 style={{ marginBottom: '1rem', color: '#333', fontSize: '1.2rem', fontWeight: '600' }}>
                          ⏱️ זמן צפייה
                        </h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                          {Object.entries(value).map(([subKey, subValue]) => (
                            <div key={subKey} style={{ padding: '1.5rem', background: '#F5E6D3', borderRadius: '8px' }}>
                              <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
                                {subKey.replace(/_/g, ' ')}
                              </div>
                              <div style={{ fontSize: '1.5rem', fontWeight: '600', color: '#333' }}>
                                {renderValue(subValue)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  
                  // הצגה כללית לאובייקטים אחרים
                  return (
                    <div key={key} style={{ marginBottom: '2rem' }}>
                      <h4 style={{ marginBottom: '1rem', color: '#333', fontSize: '1.2rem', fontWeight: '600' }}>
                        {key.replace(/_/g, ' ')}
                      </h4>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                        {Object.entries(value).map(([subKey, subValue]) => {
                          // אם זה עוד אובייקט מקונן, נציג אותו בטבלה
                          if (subValue && typeof subValue === 'object' && !Array.isArray(subValue) && !(subValue instanceof Date)) {
                            return (
                              <div key={subKey} style={{ padding: '1rem', background: '#F5E6D3', borderRadius: '6px', gridColumn: '1 / -1' }}>
                                <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem', fontWeight: '600' }}>
                                  {subKey.replace(/_/g, ' ')}
                                </div>
                                <div style={{ background: 'white', padding: '1rem', borderRadius: '4px', fontSize: '0.9rem' }}>
                                  {Object.entries(subValue).map(([k, v]) => (
                                    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #eee' }}>
                                      <span style={{ color: '#666' }}>{k.replace(/_/g, ' ')}:</span>
                                      <span style={{ fontWeight: '600' }}>{renderValue(v)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          }
                          return (
                            <div key={subKey} style={{ padding: '1.5rem', background: '#F5E6D3', borderRadius: '8px' }}>
                              <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
                                {subKey.replace(/_/g, ' ')}
                              </div>
                              <div style={{ fontSize: '1.5rem', fontWeight: '600', color: '#333' }}>
                                {renderValue(subValue)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
                return null;
              }).filter(Boolean)}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-text">אין נתונים להצגה</div>
            </div>
          )}
        </div>
      )}

      {/* יצירות הכי נצפות */}
      {activeView === 'top' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">🏆 היצירות הכי נצפות</h3>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <label style={{ fontSize: '0.9rem' }}>מספר יצירות:</label>
              <input
                className="form-input"
                type="number"
                value={topLimit}
                onChange={e => setTopLimit(parseInt(e.target.value) || 10)}
                style={{ width: '80px' }}
                min="1"
                max="100"
              />
              <button className="btn btn-primary" onClick={fetchTopArtworks} disabled={loading}>
                {loading ? 'טוען...' : '🔄 רענן'}
              </button>
            </div>
          </div>
          {loading && topArtworks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div className="spinner"></div>
              <p>טוען נתונים...</p>
            </div>
          ) : topArtworks.length > 0 ? (
            <div className="table-wrapper">
              <table className="table" style={{ minWidth: '600px' }}>
                <thead>
                  <tr>
                    <th>מיקום</th>
                    <th>ID יצירה</th>
                    <th>כותרת / אמן</th>
                    <th>צפיות</th>
                    <th>זמן צפייה כולל</th>
                    <th>זמן צפייה ממוצע</th>
                  </tr>
                </thead>
                <tbody>
                  {topArtworks.map((artwork, index) => {
                    // טיפול במבנה הנתונים הספציפי
                    const artworkId = artwork.artwork_id || artwork.id || artwork.ID || '—';
                    const title = artwork.artwork_title || artwork.title || artwork.name || '—';
                    const artist = artwork.artist || artwork.artist_name || '—';
                    const views = parseInt(artwork.views || artwork.total_views || artwork.view_count || 0);
                    const totalViewTime = parseFloat(artwork.total_time || artwork.total_view_time || artwork.view_time || 0);
                    const avgViewTime = parseFloat(artwork.avg_time || artwork.average_view_time || artwork.avg_view_time || (views > 0 ? totalViewTime / views : 0));
                    
                    return (
                      <tr key={artworkId || index}>
                        <td><strong>#{index + 1}</strong></td>
                        <td>{artworkId}</td>
                        <td>
                          <div style={{ fontWeight: '600' }}>{title}</div>
                          {artist && artist !== '—' && (
                            <div style={{ fontSize: '0.85rem', color: '#666', marginTop: '0.25rem' }}>
                              {artist}
                            </div>
                          )}
                        </td>
                        <td>{views.toLocaleString()}</td>
                        <td>{formatTime(totalViewTime)}</td>
                        <td>{formatTime(avgViewTime)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-text">אין נתונים להצגה</div>
            </div>
          )}
        </div>
      )}

      {/* זמן צפייה */}
      {activeView === 'view-time' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">⏱️ נתוני זמן צפייה</h3>
            <button className="btn btn-primary" onClick={fetchViewTime} disabled={loading}>
              {loading ? 'טוען...' : '🔄 רענן'}
            </button>
          </div>
          <div style={{ marginBottom: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">מתאריך</label>
              <input
                className="form-input"
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">עד תאריך</label>
              <input
                className="form-input"
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
              />
            </div>
          </div>
          {loading && viewTime.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div className="spinner"></div>
              <p>טוען נתונים...</p>
            </div>
          ) : viewTime.length > 0 ? (
            <div className="table-wrapper">
              <table className="table" style={{ minWidth: '600px' }}>
                <thead>
                  <tr>
                    <th>ID יצירה</th>
                    <th>תאריך</th>
                    <th>צפיות</th>
                    <th>זמן צפייה</th>
                  </tr>
                </thead>
                <tbody>
                  {viewTime.map((item, index) => (
                    <tr key={index}>
                      <td>{item.artwork_id || item.id}</td>
                      <td>{item.date ? new Date(item.date).toLocaleDateString('he-IL') : '—'}</td>
                      <td>{item.views || 0}</td>
                      <td>{formatTime(item.view_time || item.total_view_time)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-text">אין נתונים להצגה</div>
            </div>
          )}
        </div>
      )}

      {/* שיתופים */}
      {activeView === 'shares' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">📤 נתוני שיתופים</h3>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <label style={{ fontSize: '0.9rem' }}>פלטפורמה:</label>
              <select
                className="form-select"
                value={platform}
                onChange={e => setPlatform(e.target.value)}
                style={{ width: '150px' }}
              >
                <option value="facebook">Facebook</option>
                <option value="twitter">Twitter</option>
                <option value="linkedin">LinkedIn</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
              <button className="btn btn-primary" onClick={fetchShares} disabled={loading}>
                {loading ? 'טוען...' : '🔄 רענן'}
              </button>
            </div>
          </div>
          {loading && !shares ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div className="spinner"></div>
              <p>טוען נתונים...</p>
            </div>
          ) : shares ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              {Object.entries(shares).map(([key, value]) => {
                // טיפול בערכים שהם אובייקטים
                if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
                  return (
                    <div key={key} style={{ padding: '1rem', background: '#F5E6D3', borderRadius: '6px', gridColumn: '1 / -1' }}>
                      <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem', fontWeight: '600' }}>
                        {key.replace(/_/g, ' ')}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem' }}>
                        {Object.entries(value).map(([subKey, subValue]) => (
                          <div key={subKey} style={{ padding: '0.5rem', background: 'white', borderRadius: '4px' }}>
                            <div style={{ fontSize: '0.8rem', color: '#999' }}>{subKey.replace(/_/g, ' ')}</div>
                            <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>
                              {typeof subValue === 'number' ? subValue.toLocaleString() : String(subValue || '—')}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={key} style={{ padding: '1rem', background: '#F5E6D3', borderRadius: '6px' }}>
                    <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
                      {key.replace(/_/g, ' ')}
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: '600', color: '#333' }}>
                      {typeof value === 'number' 
                        ? value.toLocaleString() 
                        : (value instanceof Date 
                          ? new Date(value).toLocaleDateString('he-IL')
                          : String(value || '—')
                        )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-text">אין נתונים להצגה</div>
            </div>
          )}
        </div>
      )}

      {/* יצירה ספציפית */}
      {activeView === 'artwork' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">🖼️ נתוני יצירה ספציפית</h3>
          </div>
          <div style={{ marginBottom: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <label className="form-label">ID יצירה:</label>
            <input
              className="form-input"
              type="number"
              value={selectedArtworkId}
              onChange={e => setSelectedArtworkId(e.target.value)}
              placeholder="לדוגמה: 869"
              style={{ width: '150px' }}
            />
            <button 
              className="btn btn-primary" 
              onClick={() => fetchArtworkStats(selectedArtworkId)} 
              disabled={loading || !selectedArtworkId}
            >
              {loading ? 'טוען...' : '🔍 חפש'}
            </button>
          </div>
          {loading && !artworkStats ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div className="spinner"></div>
              <p>טוען נתונים...</p>
            </div>
          ) : artworkStats ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              {Object.entries(artworkStats).map(([key, value]) => {
                // טיפול בערכים שהם אובייקטים
                if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
                  return (
                    <div key={key} style={{ padding: '1rem', background: '#F5E6D3', borderRadius: '6px', gridColumn: '1 / -1' }}>
                      <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem', fontWeight: '600' }}>
                        {key.replace(/_/g, ' ')}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem' }}>
                        {Object.entries(value).map(([subKey, subValue]) => (
                          <div key={subKey} style={{ padding: '0.5rem', background: 'white', borderRadius: '4px' }}>
                            <div style={{ fontSize: '0.8rem', color: '#999' }}>{subKey.replace(/_/g, ' ')}</div>
                            <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>
                              {typeof subValue === 'number' 
                                ? (subKey.includes('time') || subKey.includes('Time') 
                                  ? formatTime(subValue) 
                                  : subValue.toLocaleString())
                                : String(subValue || '—')
                              }
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={key} style={{ padding: '1rem', background: '#F5E6D3', borderRadius: '6px' }}>
                    <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
                      {key.replace(/_/g, ' ')}
                    </div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '600', color: '#333' }}>
                      {typeof value === 'number' 
                        ? (key.includes('time') || key.includes('Time') ? formatTime(value) : value.toLocaleString())
                        : (value instanceof Date 
                          ? new Date(value).toLocaleDateString('he-IL') 
                          : (Array.isArray(value) 
                            ? `${value.length} פריטים`
                            : String(value || '—')
                          )
                        )
                      }
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-text">הזן ID יצירה כדי לראות נתונים</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AnalyticsDashboard;

