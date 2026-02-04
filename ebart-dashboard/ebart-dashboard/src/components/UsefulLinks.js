import React, { useState, useEffect } from 'react';
import './UsefulLinks.css';

const UsefulLinks = () => {
  const [links, setLinks] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    description: '',
    category: 'כללי'
  });
  const [editingId, setEditingId] = useState(null);
  const [filterCategory, setFilterCategory] = useState('הכל');
  const [searchQuery, setSearchQuery] = useState('');

  // טעינת לינקים מ-LocalStorage בעת טעינת הקומפוננטה
  useEffect(() => {
    const savedLinks = localStorage.getItem('useful_links');
    if (savedLinks) {
      try {
        setLinks(JSON.parse(savedLinks));
      } catch (error) {
        console.error('Error loading links:', error);
      }
    }
  }, []);

  // שמירת לינקים ל-LocalStorage בכל שינוי
  useEffect(() => {
    localStorage.setItem('useful_links', JSON.stringify(links));
  }, [links]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.url) {
      alert('נא למלא שם וכתובת URL');
      return;
    }

    if (editingId) {
      // עדכון לינק קיים
      setLinks(prev => prev.map(link => 
        link.id === editingId 
          ? { ...formData, id: editingId, updatedAt: new Date().toISOString() }
          : link
      ));
      setEditingId(null);
    } else {
      // הוספת לינק חדש
      const newLink = {
        ...formData,
        id: Date.now().toString(),
        createdAt: new Date().toISOString()
      };
      setLinks(prev => [newLink, ...prev]);
    }

    // איפוס הטופס
    setFormData({
      name: '',
      url: '',
      description: '',
      category: 'כללי'
    });
    setShowAddForm(false);
  };

  const handleEdit = (link) => {
    setFormData({
      name: link.name,
      url: link.url,
      description: link.description || '',
      category: link.category || 'כללי'
    });
    setEditingId(link.id);
    setShowAddForm(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('האם אתה בטוח שברצונך למחוק לינק זה?')) {
      setLinks(prev => prev.filter(link => link.id !== id));
    }
  };

  const handleCancel = () => {
    setFormData({
      name: '',
      url: '',
      description: '',
      category: 'כללי'
    });
    setEditingId(null);
    setShowAddForm(false);
  };

  // סינון לינקים
  const filteredLinks = links.filter(link => {
    const matchesCategory = filterCategory === 'הכל' || link.category === filterCategory;
    const matchesSearch = !searchQuery || 
      link.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      link.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (link.description && link.description.toLowerCase().includes(searchQuery.toLowerCase()));
    
    return matchesCategory && matchesSearch;
  });

  // קטגוריות ייחודיות
  const categories = ['הכל', ...new Set(links.map(link => link.category || 'כללי'))];

  const getCategoryIcon = (category) => {
    const icons = {
      'כללי': '🔗',
      'כלים': '🛠️',
      'מוזיאונים': '🏛️',
      'מחקר': '📚',
      'עיצוב': '🎨',
      'מדיה חברתית': '📱',
      'אנליטיקס': '📊',
      'AI': '🤖',
      'אחסון': '☁️'
    };
    return icons[category] || '🔗';
  };

  return (
    <div className="useful-links-container">
      <div className="useful-links-header">
        <div className="header-title">
          <h1>🔗 לינקים שימושיים</h1>
          <p className="header-subtitle">ניהול מרכזי של כל הלינקים החשובים שלך</p>
        </div>
        <button 
          className="btn btn-primary add-link-btn"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? '✕ סגור' : '➕ הוסף לינק'}
        </button>
      </div>

      {/* סטטיסטיקות */}
      <div className="links-stats">
        <div className="stat-card">
          <div className="stat-icon">🔗</div>
          <div className="stat-content">
            <div className="stat-value">{links.length}</div>
            <div className="stat-label">סך הכל לינקים</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📁</div>
          <div className="stat-content">
            <div className="stat-value">{categories.length - 1}</div>
            <div className="stat-label">קטגוריות</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🔍</div>
          <div className="stat-content">
            <div className="stat-value">{filteredLinks.length}</div>
            <div className="stat-label">לינקים מוצגים</div>
          </div>
        </div>
      </div>

      {/* טופס הוספה/עריכה */}
      {showAddForm && (
        <div className="add-link-form-container">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                {editingId ? '✏️ עריכת לינק' : '➕ הוסף לינק חדש'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="add-link-form">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">שם הלינק *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="למשל: Google Analytics"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">קטגוריה</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="form-select"
                  >
                    <option value="כללי">כללי</option>
                    <option value="כלים">כלים</option>
                    <option value="מוזיאונים">מוזיאונים</option>
                    <option value="מחקר">מחקר</option>
                    <option value="עיצוב">עיצוב</option>
                    <option value="מדיה חברתית">מדיה חברתית</option>
                    <option value="אנליטיקס">אנליטיקס</option>
                    <option value="AI">AI</option>
                    <option value="אחסון">אחסון</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">כתובת URL *</label>
                <input
                  type="url"
                  name="url"
                  value={formData.url}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="https://example.com"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">תיאור</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  className="form-textarea"
                  rows="3"
                  placeholder="תיאור קצר של הלינק (אופציונלי)"
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {editingId ? '💾 שמור שינויים' : '➕ הוסף לינק'}
                </button>
                <button type="button" onClick={handleCancel} className="btn btn-secondary">
                  ✕ ביטול
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* סינון וחיפוש */}
      <div className="links-filters">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="חפש לינקים..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="category-filters">
          {categories.map(category => (
            <button
              key={category}
              className={`category-filter-btn ${filterCategory === category ? 'active' : ''}`}
              onClick={() => setFilterCategory(category)}
            >
              {getCategoryIcon(category)} {category}
            </button>
          ))}
        </div>
      </div>

      {/* רשימת לינקים */}
      <div className="links-grid">
        {filteredLinks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔗</div>
            <h3>אין לינקים להצגה</h3>
            <p>
              {searchQuery || filterCategory !== 'הכל' 
                ? 'לא נמצאו לינקים התואמים את החיפוש'
                : 'הוסף את הלינק הראשון שלך כדי להתחיל'
              }
            </p>
          </div>
        ) : (
          filteredLinks.map(link => (
            <div key={link.id} className="link-card">
              <div className="link-card-header">
                <div className="link-category-badge">
                  {getCategoryIcon(link.category)} {link.category}
                </div>
                <div className="link-actions">
                  <button
                    onClick={() => handleEdit(link)}
                    className="icon-btn edit-btn"
                    title="ערוך"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(link.id)}
                    className="icon-btn delete-btn"
                    title="מחק"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              <div className="link-card-body">
                <h3 className="link-name">{link.name}</h3>
                {link.description && (
                  <p className="link-description">{link.description}</p>
                )}
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-url"
                >
                  🔗 {link.url}
                </a>
              </div>

              <div className="link-card-footer">
                <span className="link-date">
                  📅 {new Date(link.createdAt).toLocaleDateString('he-IL')}
                </span>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="visit-btn"
                >
                  פתח לינק →
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default UsefulLinks;
