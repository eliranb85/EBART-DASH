import React, { useState } from 'react';
import { scrapeUrl, scrapeMultipleUrls, testScrapingService } from '../services/scrapingService';
import './WebScraper.css';

function WebScraper() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [results, setResults] = useState(null);
  
  // Form state
  const [url, setUrl] = useState('');
  const [method, setMethod] = useState('auto');
  const [selectors, setSelectors] = useState('');
  const [multipleUrls, setMultipleUrls] = useState('');
  const [scrapeMode, setScrapeMode] = useState('single'); // 'single' or 'multiple'

  const handleScrape = async (e) => {
    e.preventDefault();
    
    if (scrapeMode === 'single' && !url.trim()) {
      setError('אנא הזן URL');
      return;
    }

    if (scrapeMode === 'multiple' && !multipleUrls.trim()) {
      setError('אנא הזן URLs (מופרדים בשורות)');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setResults(null);

    try {
      // Parse selectors
      let parsedSelectors = {};
      if (selectors.trim()) {
        try {
          parsedSelectors = JSON.parse(selectors);
        } catch (e) {
          // Try to parse as simple key:value pairs
          const lines = selectors.split('\n').filter(l => l.trim());
          lines.forEach(line => {
            const [key, ...valueParts] = line.split(':');
            if (key && valueParts.length > 0) {
              parsedSelectors[key.trim()] = valueParts.join(':').trim();
            }
          });
        }
      }

      if (scrapeMode === 'single') {
        const data = await scrapeUrl({
          url: url.trim(),
          method,
          selectors: parsedSelectors,
          options: {}
        });
        setResults(data);
        setSuccess('הסריקה הושלמה בהצלחה!');
      } else {
        const urlsArray = multipleUrls.split('\n')
          .map(u => u.trim())
          .filter(u => u.length > 0);
        
        const data = await scrapeMultipleUrls({
          urls: urlsArray,
          method,
          selectors: parsedSelectors,
          options: {}
        });
        setResults(data);
        setSuccess(`סריקה הושלמה: ${data.successful} הצליחו, ${data.failed} נכשלו`);
      }
    } catch (err) {
      console.error('❌ Scraping error:', err);
      setError(err.message || 'שגיאה בסריקה. אנא נסה שוב.');
    } finally {
      setLoading(false);
    }
  };

  const handleTest = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    setResults(null);

    try {
      const data = await testScrapingService();
      setResults(data);
      setSuccess('שירות הסריקה עובד תקין!');
    } catch (err) {
      setError(err.message || 'שגיאה בבדיקת השירות');
    } finally {
      setLoading(false);
    }
  };

  const exampleSelectors = {
    'title': 'h1',
    'paragraphs': 'p',
    'links': { selector: 'a', attr: 'href' },
    'images': { selector: 'img', attr: 'src' }
  };

  return (
    <div className="web-scraper">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">🕷️ Web Scraping</h2>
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
                  Web Scraping - חילוץ נתונים מאתרים
                </strong>
                <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                  <strong>Static (Cheerio):</strong> מהיר, מתאים לדפים סטטיים<br/>
                  <strong>Dynamic (Puppeteer):</strong> מתאים לדפים עם JavaScript<br/>
                  <strong>Auto:</strong> מנסה static קודם, נופל ל-dynamic אם נדרש
                </p>
              </div>
            </div>
          </div>

          {/* Test Button */}
          <div style={{ marginBottom: '1.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleTest}
              disabled={loading}
            >
              🧪 בדוק שירות
            </button>
          </div>

          {/* Scrape Form */}
          <form onSubmit={handleScrape} className="scraper-form">
            {/* Mode Selection */}
            <div className="form-group">
              <label className="form-label">📋 מצב סריקה</label>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="scrapeMode"
                    value="single"
                    checked={scrapeMode === 'single'}
                    onChange={(e) => setScrapeMode(e.target.value)}
                  />
                  URL יחיד
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="scrapeMode"
                    value="multiple"
                    checked={scrapeMode === 'multiple'}
                    onChange={(e) => setScrapeMode(e.target.value)}
                  />
                  מספר URLs
                </label>
              </div>
            </div>

            {/* URL Input */}
            {scrapeMode === 'single' ? (
              <div className="form-group">
                <label className="form-label">🔗 URL</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                />
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">🔗 URLs (מופרדים בשורות)</label>
                <textarea
                  className="form-textarea"
                  placeholder="https://example.com&#10;https://example2.com"
                  value={multipleUrls}
                  onChange={(e) => setMultipleUrls(e.target.value)}
                  rows={5}
                  required
                />
              </div>
            )}

            {/* Method Selection */}
            <div className="form-group">
              <label className="form-label">⚙️ שיטת סריקה</label>
              <select
                className="form-select"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option value="auto">Auto (מומלץ)</option>
                <option value="static">Static (מהיר)</option>
                <option value="dynamic">Dynamic (JavaScript)</option>
              </select>
            </div>

            {/* Selectors */}
            <div className="form-group">
              <label className="form-label">
                🎯 Selectors (JSON או key:value)
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => setSelectors(JSON.stringify(exampleSelectors, null, 2))}
                  style={{ marginRight: '0.5rem', fontSize: '0.85rem' }}
                >
                  טען דוגמה
                </button>
              </label>
              <textarea
                className="form-textarea"
                placeholder='{"title": "h1", "links": {"selector": "a", "attr": "href"}}'
                value={selectors}
                onChange={(e) => setSelectors(e.target.value)}
                rows={6}
              />
              <small style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                JSON או key:value (שורה לכל selector)
              </small>
            </div>

            {/* Submit Button */}
            <div className="form-group">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ width: '100%' }}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    סורק...
                  </>
                ) : (
                  <>
                    🕷️ התחל סריקה
                  </>
                )}
              </button>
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

          {/* Results */}
          {results && (
            <div className="scraper-results" style={{ marginTop: '2rem' }}>
              <h3>📊 תוצאות</h3>
              
              {scrapeMode === 'single' ? (
                <div className="result-card">
                  <div style={{ marginBottom: '1rem' }}>
                    <strong>URL:</strong> {results.url}<br/>
                    <strong>Method:</strong> {results.method}<br/>
                    <strong>Timestamp:</strong> {new Date(results.timestamp).toLocaleString('he-IL')}
                  </div>
                  <pre style={{
                    background: 'var(--bg-hover)',
                    padding: '1rem',
                    borderRadius: '8px',
                    overflow: 'auto',
                    maxHeight: '500px',
                    fontSize: '0.9rem'
                  }}>
                    {JSON.stringify(results.data, null, 2)}
                  </pre>
                </div>
              ) : (
                <div>
                  <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--bg-hover)', borderRadius: '8px' }}>
                    <strong>סה"כ:</strong> {results.total} | 
                    <strong style={{ color: 'green', marginRight: '1rem' }}> הצליחו:</strong> {results.successful} | 
                    <strong style={{ color: 'red' }}> נכשלו:</strong> {results.failed}
                  </div>
                  
                  {results.results.map((result, index) => (
                    <div key={index} className="result-card" style={{ marginBottom: '1rem' }}>
                      <div style={{ marginBottom: '0.5rem' }}>
                        <strong>{result.success ? '✅' : '❌'}</strong> {result.url}
                      </div>
                      {result.success ? (
                        <pre style={{
                          background: 'var(--bg-hover)',
                          padding: '1rem',
                          borderRadius: '8px',
                          overflow: 'auto',
                          maxHeight: '300px',
                          fontSize: '0.85rem'
                        }}>
                          {JSON.stringify(result.data, null, 2)}
                        </pre>
                      ) : (
                        <div style={{ color: 'red', fontSize: '0.9rem' }}>
                          {result.error}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!loading && !results && !error && (
            <div className="empty-state" style={{ marginTop: '2rem' }}>
              <div className="empty-state-icon">🕷️</div>
              <div className="empty-state-text">הזן URL כדי להתחיל סריקה</div>
              <div className="empty-state-subtext">תוכל לחלץ נתונים מאתרים שונים</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default WebScraper;
