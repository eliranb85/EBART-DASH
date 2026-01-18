import React, { useState, useEffect } from 'react';
import { 
  getPasswords, 
  getPassword, 
  createPassword, 
  updatePassword, 
  deletePassword, 
  getPasswordCategories,
  checkPasswordStrength
} from '../services/api';
import './PasswordManager.css';

function PasswordManager() {
  const [passwords, setPasswords] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showPassword, setShowPassword] = useState({});
  const [decryptedPasswords, setDecryptedPasswords] = useState({});
  
  // פילטרים
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterSearch, setFilterSearch] = useState('');
  const [filterFavorite, setFilterFavorite] = useState(false);
  
  // טופס
  const [formData, setFormData] = useState({
    title: '',
    username: '',
    password: '',
    url: '',
    notes: '',
    category: 'General',
    tags: [],
    expiresAt: '',
    isFavorite: false
  });
  
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [newTag, setNewTag] = useState('');

  useEffect(() => {
    try {
      fetchPasswords();
      fetchCategories();
    } catch (err) {
      console.error('❌ Error in useEffect:', err);
      setMessage('❌ שגיאה בטעינת נתונים: ' + (err.message || 'Unknown error'));
    }
  }, [filterCategory, filterFavorite]);

  useEffect(() => {
    try {
      if (formData.password) {
        checkStrength(formData.password);
      } else {
        setPasswordStrength(null);
      }
    } catch (err) {
      console.error('❌ Error checking password strength:', err);
      setPasswordStrength(null);
    }
  }, [formData.password]);

  const fetchPasswords = async () => {
    try {
      setLoading(true);
      const filters = {};
      if (filterCategory !== 'all') filters.category = filterCategory;
      if (filterSearch) filters.search = filterSearch;
      if (filterFavorite) filters.favorite = true;
      
      const data = await getPasswords(filters);
      setPasswords(data);
    } catch (err) {
      setMessage('❌ שגיאה בטעינת ססמאות: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await getPasswordCategories();
      setCategories(data);
    } catch (err) {
      console.error('❌ Error fetching categories:', err);
    }
  };

  const checkStrength = async (password) => {
    try {
      const result = await checkPasswordStrength(password);
      setPasswordStrength(result);
    } catch (err) {
      console.error('❌ Error checking password strength:', err);
    }
  };

  const handleFetchPassword = async (id) => {
    try {
      if (decryptedPasswords[id]) {
        setShowPassword({ ...showPassword, [id]: !showPassword[id] });
        return;
      }
      
      const data = await getPassword(id, true);
      setDecryptedPasswords({ ...decryptedPasswords, [id]: data.password });
      setShowPassword({ ...showPassword, [id]: true });
    } catch (err) {
      setMessage('❌ שגיאה בפענוח ססמה: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setMessage('');
      
      console.log('📝 Submitting password form:', {
        editingId,
        hasTitle: !!formData.title,
        hasPassword: !!formData.password
      });
      
      if (editingId) {
        await updatePassword(editingId, formData);
        setMessage('✅ ססמה עודכנה בהצלחה!');
      } else {
        await createPassword(formData);
        setMessage('✅ ססמה נוצרה בהצלחה!');
      }
      
      resetForm();
      fetchPasswords();
      fetchCategories();
      
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('❌ Error in handleSubmit:', err);
      const errorMessage = err.message || err.response?.data?.error || 'שגיאה לא ידועה';
      setMessage('❌ שגיאה: ' + errorMessage);
      
      // Keep message visible longer for errors
      setTimeout(() => setMessage(''), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('האם אתה בטוח שברצונך למחוק ססמה זו?')) {
      return;
    }
    
    try {
      setLoading(true);
      await deletePassword(id);
      setMessage('✅ ססמה נמחקה בהצלחה!');
      fetchPasswords();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ שגיאה במחיקה: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (password) => {
    try {
      if (!password || !password._id) {
        console.error('❌ Invalid password object:', password);
        setMessage('❌ שגיאה: נתוני ססמה לא תקינים');
        return;
      }
      
      setEditingId(password._id);
      setFormData({
        title: password.title || '',
        username: password.username || '',
        password: '', // לא נציג ססמה קיימת
        url: password.url || '',
        notes: password.notes || '',
        category: password.category || 'General',
        tags: Array.isArray(password.tags) ? password.tags : [],
        expiresAt: password.expiresAt ? new Date(password.expiresAt).toISOString().split('T')[0] : '',
        isFavorite: password.isFavorite || false
      });
      setShowForm(true);
    } catch (err) {
      console.error('❌ Error editing password:', err);
      setMessage('❌ שגיאה בעריכת ססמה: ' + (err.message || 'Unknown error'));
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      username: '',
      password: '',
      url: '',
      notes: '',
      category: 'General',
      tags: [],
      expiresAt: '',
      isFavorite: false
    });
    setEditingId(null);
    setShowForm(false);
    setPasswordStrength(null);
    setNewTag('');
  };

  const handleAddTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData({ ...formData, tags: [...formData.tags, newTag.trim()] });
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData({ ...formData, tags: formData.tags.filter(tag => tag !== tagToRemove) });
  };

  const generatePassword = () => {
    const length = 16;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    setFormData({ ...formData, password });
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      setMessage('✅ הועתק ללוח!');
      setTimeout(() => setMessage(''), 2000);
    });
  };

  const filteredPasswords = (passwords || []).filter(p => {
    if (!p) return false;
    if (filterSearch) {
      const searchLower = filterSearch.toLowerCase();
      return (
        (p.title && p.title.toLowerCase().includes(searchLower)) ||
        (p.username && p.username.toLowerCase().includes(searchLower)) ||
        (p.url && p.url.toLowerCase().includes(searchLower)) ||
        (p.tags && Array.isArray(p.tags) && p.tags.some(tag => tag && tag.toLowerCase().includes(searchLower)))
      );
    }
    return true;
  });

  const getStrengthColor = (strength) => {
    if (strength >= 5) return '#10b981'; // ירוק
    if (strength >= 3) return '#f59e0b'; // כתום
    return '#ef4444'; // אדום
  };

  return (
    <div className="password-manager-container">
      <div className="password-manager-header">
        <h2>🔐 ניהול ססמאות מאובטח</h2>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? '✖️ ביטול' : '➕ הוסף ססמה'}
        </button>
      </div>

      {message && (
        <div className={`password-message ${message.includes('✅') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      {/* פילטרים */}
      <div className="password-filters">
        <input
          type="text"
          placeholder="🔍 חיפוש..."
          value={filterSearch}
          onChange={(e) => setFilterSearch(e.target.value)}
          className="form-input"
        />
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="form-select"
        >
          <option value="all">כל הקטגוריות</option>
          {(categories || []).map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={filterFavorite}
            onChange={(e) => setFilterFavorite(e.target.checked)}
          />
          ⭐ מועדפים בלבד
        </label>
      </div>

      {/* טופס */}
      {showForm && (
        <div className="password-form-card">
          <h3>{editingId ? '✏️ ערוך ססמה' : '➕ ססמה חדשה'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>כותרת *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label>שם משתמש</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label>
                ססמה *
                <button
                  type="button"
                  onClick={generatePassword}
                  className="btn btn-secondary btn-sm"
                  style={{ marginRight: '0.5rem' }}
                >
                  🎲 יצירת ססמה
                </button>
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required={!editingId}
                className="form-input"
              />
              {passwordStrength && (
                <div className="password-strength-indicator">
                  <div 
                    className="strength-bar"
                    style={{
                      width: `${(passwordStrength.strength / passwordStrength.maxStrength) * 100}%`,
                      backgroundColor: getStrengthColor(passwordStrength.strength)
                    }}
                  />
                  <span className="strength-text">
                    חוזק: {passwordStrength.strengthLevel} ({passwordStrength.strength}/{passwordStrength.maxStrength})
                  </span>
                  {passwordStrength.feedback && Array.isArray(passwordStrength.feedback) && passwordStrength.feedback.length > 0 && (
                    <ul className="strength-feedback">
                      {passwordStrength.feedback.map((fb, i) => (
                        <li key={i}>{fb || ''}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>URL</label>
                <input
                  type="url"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  className="form-input"
                  placeholder="https://example.com"
                />
              </div>
              <div className="form-group">
                <label>קטגוריה</label>
                <input
                  type="text"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="form-input"
                  list="categories-list"
                />
                <datalist id="categories-list">
                  {(categories || []).map(cat => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="form-group">
              <label>תגיות</label>
              <div className="tags-input">
                <div className="tags-list">
                  {(formData.tags || []).map((tag, i) => (
                    <span key={i} className="tag">
                      {tag || ''}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="tag-remove"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="tag-input-row">
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                    placeholder="הוסף תגית..."
                    className="form-input"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="btn btn-secondary btn-sm"
                  >
                    הוסף
                  </button>
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>תאריך תפוגה</label>
                <input
                  type="date"
                  value={formData.expiresAt}
                  onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.isFavorite}
                    onChange={(e) => setFormData({ ...formData, isFavorite: e.target.checked })}
                  />
                  ⭐ מועדף
                </label>
              </div>
            </div>

            <div className="form-group">
              <label>הערות</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="form-input"
                rows="3"
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? '⏳ שומר...' : (editingId ? '💾 עדכן' : '➕ הוסף')}
              </button>
              <button type="button" onClick={resetForm} className="btn btn-secondary">
                ביטול
              </button>
            </div>
          </form>
        </div>
      )}

      {/* רשימת ססמאות */}
      <div className="passwords-grid">
        {loading && passwords.length === 0 ? (
          <div className="loading">⏳ טוען...</div>
        ) : filteredPasswords.length === 0 ? (
          <div className="empty-state">
            <p>אין ססמאות להצגה</p>
          </div>
        ) : (
          filteredPasswords.map((password) => (
            <div key={password._id} className="password-card">
              <div className="password-card-header">
                <h3>{password.title}</h3>
                {password.isFavorite && <span className="favorite-icon">⭐</span>}
              </div>
              
              <div className="password-card-content">
                {password.username && (
                  <div className="password-field">
                    <label>שם משתמש:</label>
                    <div className="field-value">
                      <span>{password.username}</span>
                      <button
                        onClick={() => copyToClipboard(password.username)}
                        className="btn-icon"
                        title="העתק"
                      >
                        📋
                      </button>
                    </div>
                  </div>
                )}
                
                <div className="password-field">
                  <label>ססמה:</label>
                  <div className="field-value">
                    <span className="password-masked">
                      {showPassword[password._id] 
                        ? decryptedPasswords[password._id] || '●'.repeat(12)
                        : '●'.repeat(12)}
                    </span>
                    <div className="password-actions">
                      <button
                        onClick={() => handleFetchPassword(password._id)}
                        className="btn-icon"
                        title={showPassword[password._id] ? 'הסתר' : 'הצג'}
                      >
                        {showPassword[password._id] ? '👁️' : '🔒'}
                      </button>
                      {showPassword[password._id] && decryptedPasswords[password._id] && (
                        <button
                          onClick={() => copyToClipboard(decryptedPasswords[password._id])}
                          className="btn-icon"
                          title="העתק"
                        >
                          📋
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {password.url && (
                  <div className="password-field">
                    <label>URL:</label>
                    <a href={password.url} target="_blank" rel="noopener noreferrer" className="password-url">
                      {password.url}
                    </a>
                  </div>
                )}

                {password.category && (
                  <div className="password-field">
                    <span className="password-category">{password.category}</span>
                  </div>
                )}

                {password.tags && Array.isArray(password.tags) && password.tags.length > 0 && (
                  <div className="password-tags">
                    {password.tags.map((tag, i) => (
                      <span key={i} className="tag-small">{tag || ''}</span>
                    ))}
                  </div>
                )}

                {password.expiresAt && (
                  <div className="password-field">
                    <label>תאריך תפוגה:</label>
                    <span className={new Date(password.expiresAt) < new Date() ? 'expired' : ''}>
                      {new Date(password.expiresAt).toLocaleDateString('he-IL')}
                    </span>
                  </div>
                )}
              </div>

              <div className="password-card-actions">
                <button
                  onClick={() => handleEdit(password)}
                  className="btn btn-secondary btn-sm"
                >
                  ✏️ ערוך
                </button>
                <button
                  onClick={() => handleDelete(password._id)}
                  className="btn btn-danger btn-sm"
                >
                  🗑️ מחק
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default PasswordManager;

