import React, { useState, useEffect, useCallback } from 'react';
import { getPageContent, getPageContents, updatePageContent } from '../services/api';
import './PageContentManager.css';

const DEFAULT_PAGE_ID = 'main';
const PAGE_ID_REGEX = /^[a-z0-9_-]+$/i;

function PageContentManager() {
  const [blocks, setBlocks] = useState([]);
  const [currentPageId, setCurrentPageId] = useState(DEFAULT_PAGE_ID);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [showAddBlock, setShowAddBlock] = useState(false);
  const [newBlockId, setNewBlockId] = useState('');
  const [form, setForm] = useState({
    title: '',
    text: '',
    imageUrl: '',
    buttonLabel: '',
    buttonLink: ''
  });

  const loadBlocks = useCallback(async () => {
    try {
      const list = await getPageContents();
      setBlocks(Array.isArray(list) ? list : []);
      if (list.length === 0 && !currentPageId) setCurrentPageId(DEFAULT_PAGE_ID);
    } catch (err) {
      setBlocks([]);
    }
  }, []);

  const loadForm = useCallback(async (pageId) => {
    if (!pageId) return;
    setLoading(true);
    setMessage(null);
    try {
      const data = await getPageContent(pageId);
      setForm({
        title: (data && data.title) || '',
        text: (data && data.text) || '',
        imageUrl: (data && data.imageUrl) || '',
        buttonLabel: (data && data.buttonLabel) || '',
        buttonLink: (data && data.buttonLink) || ''
      });
    } catch (err) {
      setForm({ title: '', text: '', imageUrl: '', buttonLabel: '', buttonLink: '' });
      setMessage({ type: 'error', text: 'שגיאה בטעינת הבלוק' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBlocks();
  }, [loadBlocks]);

  useEffect(() => {
    if (currentPageId) loadForm(currentPageId);
  }, [currentPageId, loadForm]);

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setMessage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentPageId) return;
    setSaving(true);
    setMessage(null);
    try {
      await updatePageContent(currentPageId, form);
      await loadBlocks();
      setMessage({ type: 'success', text: 'התוכן נשמר. השתמש ב-Shortcode בדף באתר.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'שגיאה בשמירה' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddBlock = async (e) => {
    e.preventDefault();
    const id = newBlockId.trim().toLowerCase().replace(/\s+/g, '-');
    if (!id) {
      setMessage({ type: 'error', text: 'הזן מזהה לבלוק (אותיות, מספרים, מקף או קו תחתון)' });
      return;
    }
    if (!PAGE_ID_REGEX.test(id)) {
      setMessage({ type: 'error', text: 'מזהה יכול להכיל רק אותיות באנגלית, מספרים, מקף וקו תחתון' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await updatePageContent(id, { title: '', text: '', imageUrl: '', buttonLabel: '', buttonLink: '' });
      await loadBlocks();
      setCurrentPageId(id);
      await loadForm(id);
      setNewBlockId('');
      setShowAddBlock(false);
      setMessage({ type: 'success', text: `בלוק "${id}" נוצר. ערוך ושמור.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'שגיאה ביצירת בלוק' });
    } finally {
      setSaving(false);
    }
  };

  const blockList = blocks.length > 0 ? blocks : (currentPageId ? [{ pageId: currentPageId }] : [{ pageId: DEFAULT_PAGE_ID }]);
  const uniqueIds = [...new Set(blockList.map(b => b.pageId).concat(currentPageId || DEFAULT_PAGE_ID))].filter(Boolean).sort();

  return (
    <div className="page-content-manager">
      <div className="page-content-manager__header">
        <h2 className="page-content-manager__title">🌐 תוכן דף באתר</h2>
        <p className="page-content-manager__subtitle">
          ניהול כמה בלוקי תוכן (כותרת, טקסט, תמונה, כפתור). כל בלוק מוצג בווורדפרס עם Shortcode נפרד.
        </p>
      </div>

      {message && (
        <div className={`page-content-manager__message page-content-manager__message--${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="page-content-manager__layout">
        <aside className="page-content-manager__sidebar card">
          <h3 className="page-content-manager__sidebar-title">בלוקים</h3>
          <ul className="page-content-manager__block-list">
            {uniqueIds.map(id => (
              <li key={id}>
                <button
                  type="button"
                  className={`page-content-manager__block-btn ${currentPageId === id ? 'active' : ''}`}
                  onClick={() => setCurrentPageId(id)}
                >
                  <span className="page-content-manager__block-id">{id}</span>
                </button>
              </li>
            ))}
          </ul>
          {!showAddBlock ? (
            <button type="button" className="btn btn-secondary page-content-manager__add-btn" onClick={() => setShowAddBlock(true)}>
              ＋ בלוק חדש
            </button>
          ) : (
            <form onSubmit={handleAddBlock} className="page-content-manager__add-form">
              <input
                type="text"
                className="form-input"
                value={newBlockId}
                onChange={e => setNewBlockId(e.target.value)}
                placeholder="מזהה (למשל hero, about)"
                dir="ltr"
                autoFocus
              />
              <div className="page-content-manager__add-actions">
                <button type="submit" className="btn btn-primary" disabled={saving}>הוסף</button>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowAddBlock(false); setNewBlockId(''); }}>ביטול</button>
              </div>
            </form>
          )}
          <div className="page-content-manager__shortcode-hint">
            <span className="page-content-manager__shortcode-label">Shortcode לבלוק זה:</span>
            <code className="page-content-manager__shortcode">{`[ebart_page_content id="${currentPageId || 'main'}"]`}</code>
          </div>
        </aside>

        <div className="page-content-manager__main">
          {loading ? (
            <div className="page-content-manager__loading">טוען...</div>
          ) : (
            <form className="page-content-manager__form card" onSubmit={handleSubmit}>
              <h3 className="page-content-manager__form-heading">בלוק: {currentPageId || 'main'}</h3>
              <div className="page-content-manager__grid">
                <div className="page-content-manager__fields">
                  <div className="form-group">
                    <label className="form-label">כותרת</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.title}
                      onChange={e => handleChange('title', e.target.value)}
                      placeholder="כותרת"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">טקסט</label>
                    <textarea
                      className="form-input page-content-manager__textarea"
                      rows={5}
                      value={form.text}
                      onChange={e => handleChange('text', e.target.value)}
                      placeholder="תוכן טקסט"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">כתובת תמונה (URL)</label>
                    <input
                      type="url"
                      className="form-input"
                      value={form.imageUrl}
                      onChange={e => handleChange('imageUrl', e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">טקסט כפתור</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.buttonLabel}
                      onChange={e => handleChange('buttonLabel', e.target.value)}
                      placeholder="טקסט כפתור"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">קישור כפתור (URL)</label>
                    <input
                      type="url"
                      className="form-input"
                      value={form.buttonLink}
                      onChange={e => handleChange('buttonLink', e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'שומר...' : '💾 שמור תוכן'}
                  </button>
                </div>
                <div className="page-content-manager__preview">
                  <h3 className="page-content-manager__preview-title">תצוגה מקדימה</h3>
                  <div className="page-content-manager__preview-box">
                    {form.imageUrl && (
                      <div className="page-content-manager__preview-image-wrap">
                        <img src={form.imageUrl} alt="" className="page-content-manager__preview-image" onError={e => { e.target.style.display = 'none'; }} />
                      </div>
                    )}
                    {form.title && <h4 className="page-content-manager__preview-heading">{form.title}</h4>}
                    {form.text && <p className="page-content-manager__preview-text">{form.text}</p>}
                    {form.buttonLabel && (
                      <a href={form.buttonLink || '#'} className="page-content-manager__preview-btn" target="_blank" rel="noopener noreferrer">
                        {form.buttonLabel}
                      </a>
                    )}
                    {!form.title && !form.text && !form.imageUrl && !form.buttonLabel && (
                      <p className="page-content-manager__preview-empty">אין תוכן להצגה</p>
                    )}
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      <div className="page-content-manager__api-info card">
        <h3 className="page-content-manager__api-title">שימוש באתר</h3>
        <p className="page-content-manager__api-desc">
          הוסף בדף וורדפרס Shortcode לפי המזהה של הבלוק:
        </p>
        <p><code>[ebart_page_content]</code> — ברירת מחדל (main)</p>
        <p><code>[ebart_page_content id="hero"]</code> &nbsp; <code>[ebart_page_content id="about"]</code> &nbsp; וכו׳</p>
      </div>
    </div>
  );
}

export default PageContentManager;
