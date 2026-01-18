import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000';

function CategoriesManager() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  
  // שדות לטופס
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    slug: '',
    parent: ''
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      console.log('📥 טוען קטגוריות מ:', `${API_BASE}/api/categories`);
      const response = await axios.get(`${API_BASE}/api/categories`);
      console.log('✅ קטגוריות נטענו:', response.data.length);
      setCategories(response.data);
    } catch (err) {
      console.error('❌ שגיאה בטעינת קטגוריות:', err);
      console.error('📋 פרטי שגיאה:', {
        status: err.response?.status,
        statusText: err.response?.statusText,
        data: err.response?.data,
        url: err.config?.url
      });
      setMessage('❌ שגיאה בטעינת קטגוריות: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setMessage('');
      
      const response = await axios.post(`${API_BASE}/api/categories`, formData);
      setMessage('✅ קטגוריה נוצרה בהצלחה!');
      setShowForm(false);
      setFormData({ name: '', description: '', slug: '', parent: '' });
      fetchCategories();
      
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('שגיאה ביצירת קטגוריה:', err);
      setMessage('❌ שגיאה ביצירת קטגוריה: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id) => {
    try {
      setLoading(true);
      setMessage('');
      
      const category = categories.find(c => c.id === id);
      const updateData = {
        name: formData.name || category.name,
        description: formData.description !== undefined ? formData.description : category.description,
        slug: formData.slug || category.slug,
        parent: formData.parent || category.parent || 0
      };
      
      await axios.put(`${API_BASE}/api/categories/${id}`, updateData);
      setMessage('✅ קטגוריה עודכנה בהצלחה!');
      setEditingId(null);
      setShowForm(false);
      setFormData({ name: '', description: '', slug: '', parent: '' });
      fetchCategories();
      
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('שגיאה בעדכון קטגוריה:', err);
      setMessage('❌ שגיאה בעדכון קטגוריה: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('האם אתה בטוח שברצונך למחוק את הקטגוריה?')) {
      return;
    }

    try {
      setLoading(true);
      setMessage('');
      
      await axios.delete(`${API_BASE}/api/categories/${id}`);
      setMessage('✅ קטגוריה נמחקה בהצלחה!');
      fetchCategories();
      
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('שגיאה במחיקת קטגוריה:', err);
      setMessage('❌ שגיאה במחיקת קטגוריה: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (category) => {
    setEditingId(category.id);
    setFormData({
      name: category.name,
      description: category.description || '',
      slug: category.slug,
      parent: category.parent || ''
    });
    setShowForm(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setShowForm(false);
    setFormData({ name: '', description: '', slug: '', parent: '' });
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ margin: 0 }}>📁 ניהול קטגוריות</h2>
        <button 
          className="btn btn-primary"
          onClick={() => {
            setShowForm(!showForm);
            if (showForm) cancelEdit();
          }}
        >
          {showForm ? '✖️ ביטול' : '➕ קטגוריה חדשה'}
        </button>
      </div>

      {message && (
        <div className={`sync-status ${message.includes('✅') ? 'success' : 'error'}`} style={{ marginBottom: '1rem' }}>
          {message}
        </div>
      )}

      {showForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>{editingId ? '✏️ עריכת קטגוריה' : '➕ יצירת קטגוריה חדשה'}</h3>
          <form onSubmit={editingId ? (e) => { e.preventDefault(); handleUpdate(editingId); } : handleCreate}>
            <div className="form-group">
              <label className="form-label">שם הקטגוריה *</label>
              <input
                className="form-input"
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">תיאור</label>
              <textarea
                className="form-textarea"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Slug (כתובת URL)</label>
              <input
                className="form-input"
                type="text"
                value={formData.slug}
                onChange={e => setFormData({ ...formData, slug: e.target.value })}
                placeholder="ייווצר אוטומטית אם לא מוגדר"
              />
            </div>

            <div className="form-group">
              <label className="form-label">קטגוריה אב</label>
              <select
                className="form-select"
                value={formData.parent}
                onChange={e => setFormData({ ...formData, parent: e.target.value })}
              >
                <option value="">אין (קטגוריה ראשית)</option>
                {categories
                  .filter(c => c.id !== editingId)
                  .map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button className="btn btn-success" type="submit" disabled={loading}>
                {loading ? 'שומר...' : editingId ? '💾 עדכן' : '➕ צור'}
              </button>
              <button className="btn btn-secondary" type="button" onClick={cancelEdit}>
                ביטול
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>📋 רשימת קטגוריות ({categories.length})</h3>
        
        {loading && !categories.length ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="spinner"></div>
            <p>טוען קטגוריות...</p>
          </div>
        ) : categories.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <div className="empty-state-text">אין קטגוריות</div>
            <div className="empty-state-subtext">צור קטגוריה חדשה כדי להתחיל</div>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table" style={{ minWidth: '600px' }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>שם</th>
                  <th>Slug</th>
                  <th>תיאור</th>
                  <th>קטגוריה אב</th>
                  <th>מספר יצירות</th>
                  <th>פעולות</th>
                </tr>
              </thead>
              <tbody>
                {categories.map(category => (
                  <tr key={category.id}>
                    <td>{category.id}</td>
                    <td><strong>{category.name}</strong></td>
                    <td>{category.slug}</td>
                    <td>{category.description || '—'}</td>
                    <td>
                      {category.parent ? (
                        categories.find(c => c.id === category.parent)?.name || `ID: ${category.parent}`
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{category.count || 0}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          className="btn btn-secondary"
                          onClick={() => startEdit(category)}
                          style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}
                        >
                          ✏️ ערוך
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDelete(category.id)}
                          style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}
                        >
                          🗑️ מחק
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default CategoriesManager;

