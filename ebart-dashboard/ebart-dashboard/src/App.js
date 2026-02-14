import React, { useEffect, useState, useCallback } from 'react';
import { getArtworks, updateArtwork, deleteArtwork, syncFromWordPress, getTasks } from './services/api';
import ArtworkRow from './components/ArtworkRow';
import ArtworkCard from './components/ArtworkCard';
import Analytics from './components/Analytics';
import SaleStatusChart from './components/SaleStatusChart';
import NewArtworkForm from './components/NewArtworkForm';
import ExportButton from './components/ExportButton';
import CategoriesManager from './components/CategoriesManager';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import TasksBoard from './components/TasksBoard';
import Calendar from './components/Calendar';
import AIChat from './components/AIChat';
import AIChatReasoning from './components/AIChatReasoning';
import AITraining from './components/AITraining';
import InstagramFeed from './components/InstagramFeed';
import InstagramProfileCard from './components/InstagramProfileCard';
import ImageGenerator from './components/ImageGenerator';
import ImageAnalyzer from './components/ImageAnalyzer';
import PasswordManager from './components/PasswordManager';
import ArtworkAnalyzer from './components/ArtworkAnalyzer';
import MuseumSearch from './components/MuseumSearch';
import GalleryLocations from './components/GalleryLocations';
import WebScraper from './components/WebScraper';
import GoogleStorage from './components/GoogleStorage';
import UsefulLinks from './components/UsefulLinks';
import PageContentManager from './components/PageContentManager';
import CRMSidebar from './components/CRMSidebar';
import ClientsManager from './components/ClientsManager';
import InternalTrackingTable from './components/InternalTrackingTable';
import Settings from './components/Settings';
import DarkModeToggle from './components/DarkModeToggle';
import { useNotifications } from './contexts/NotificationContext';
import './App.css';
import './components/SharedStyles.css';

function App() {
  const [artworks, setArtworks] = useState([]);
  const [filteredArtworks, setFilteredArtworks] = useState([]);
  const [filter, setFilter] = useState('הכל');
  const [syncStatus, setSyncStatus] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // חיפוש וסינון
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('הכל');
  const [filterCurrency, setFilterCurrency] = useState('הכל');
  const [filterYear, setFilterYear] = useState('');
  const [filterPriceRange, setFilterPriceRange] = useState({ min: '', max: '' });
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [successMessage, setSuccessMessage] = useState(null);
  const [artworksViewMode, setArtworksViewMode] = useState('cards'); // 'table' | 'cards' - cards ברירת מחדל לראייה ברורה
  const { notifySyncComplete, notifyNewArtwork, notifyUpcomingTask } = useNotifications();

  useEffect(() => {
    async function fetchData() {
      try {
        const data = await getArtworks();
        console.log('📦 Total artworks fetched:', data.length);
        if (data && data.length > 0) {
          const sample = data[0];
          console.log('🔍 Sample artwork fields:', {
            title: sample.title,
            price: sample.price,
            priceIls: sample.priceIls,
            artistName: sample.artistName,
            medium: sample.medium,
            description: sample.description ? 'exists' : 'missing',
            quote: sample.quote ? 'exists' : 'missing',
            order: sample.order,
            allKeys: Object.keys(sample)
          });
        }
        setArtworks(data || []);
        setFilteredArtworks(data || []);
      } catch (error) {
        console.error('❌ Error fetching artworks:', error);
        setArtworks([]);
        setFilteredArtworks([]);
      }
    }
    fetchData();
  }, []);

  // בדיקת משימות קרובות להתראות (כל 5 דקות)
  useEffect(() => {
    const checkUpcomingTasks = async () => {
      try {
        const tasks = await getTasks();
        const now = new Date();
        const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const notifiedKey = 'ebart_notified_tasks';
        let notified = {};
        try {
          notified = JSON.parse(sessionStorage.getItem(notifiedKey) || '{}');
        } catch (_) {}

        const upcoming = tasks.filter(t =>
          t.dueDate && t.status !== 'done' && new Date(t.dueDate) <= in24h && new Date(t.dueDate) >= now
        );

        upcoming.forEach(task => {
          const key = `${task._id}_${new Date(task.dueDate).toDateString()}`;
          if (!notified[key]) {
            notifyUpcomingTask(task.title, task.dueDate);
            notified[key] = true;
          }
        });
        sessionStorage.setItem(notifiedKey, JSON.stringify(notified));
      } catch (_) {}
    };

    checkUpcomingTasks();
    const interval = setInterval(checkUpcomingTasks, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [notifyUpcomingTask]);

  useEffect(() => {
    let filtered = [...artworks];

    // סינון לפי סטטוס מכירה
    if (filter !== 'הכל') {
      filtered = filtered.filter(a => a.saleStatus === filter);
    }

    // חיפוש בטקסט
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(a => 
        (a.title && a.title.toLowerCase().includes(query)) ||
        (a.artistName && a.artistName.toLowerCase().includes(query)) ||
        (a.inventory && a.inventory.toString().includes(query)) ||
        (a.description && a.description.toLowerCase().includes(query)) ||
        (a.excerpt && a.excerpt.toLowerCase().includes(query))
      );
    }

    // סינון לפי קטגוריה
    if (filterCategory !== 'הכל') {
      filtered = filtered.filter(a => {
        const categories = (a.categories || []).map(c => typeof c === 'object' ? c.name : c);
        return categories.includes(filterCategory);
      });
    }

    // סינון לפי מטבע
    if (filterCurrency !== 'הכל') {
      filtered = filtered.filter(a => a.currency === filterCurrency);
    }

    // סינון לפי שנה
    if (filterYear) {
      filtered = filtered.filter(a => a.year && a.year.toString().includes(filterYear));
    }

    // סינון לפי טווח מחיר
    if (filterPriceRange.min) {
      filtered = filtered.filter(a => {
        const price = a.price || 0;
        return price >= parseFloat(filterPriceRange.min);
      });
    }
    if (filterPriceRange.max) {
      filtered = filtered.filter(a => {
        const price = a.price || 0;
        return price <= parseFloat(filterPriceRange.max);
      });
    }

    // מיון
    filtered.sort((a, b) => {
      let aVal, bVal;
      
      switch (sortBy) {
        case 'title':
          aVal = (a.title || '').toLowerCase();
          bVal = (b.title || '').toLowerCase();
          break;
        case 'price':
          aVal = a.price || 0;
          bVal = b.price || 0;
          break;
        case 'year':
          aVal = parseInt(a.year) || 0;
          bVal = parseInt(b.year) || 0;
          break;
        case 'date':
        default:
          aVal = new Date(a.createdAt || a.date || 0);
          bVal = new Date(b.createdAt || b.date || 0);
          break;
      }

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
      } else {
        return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
      }
    });

    setFilteredArtworks(filtered);
  }, [filter, artworks, searchQuery, filterCategory, filterCurrency, filterYear, filterPriceRange, sortBy, sortOrder]);

  const handleDelete = async (id) => {
    const confirm = window.confirm("האם אתה בטוח שברצונך למחוק יצירה זו?");
    if (!confirm) return;

    const success = await deleteArtwork(id);
    if (success) {
      setArtworks(prev => prev.filter(art => art._id !== id));
    }
  };

  const handleUpdate = async (id, updatedData) => {
    try {
      const success = await updateArtwork(id, updatedData);
      if (success) {
        setArtworks(prev =>
          prev.map(art => (art._id === id ? { ...art, ...updatedData } : art))
        );
        setFilteredArtworks(prev =>
          prev.map(art => (art._id === id ? { ...art, ...updatedData } : art))
        );
        return true;
      }
      return false;
    } catch (err) {
      console.error('שגיאה בעדכון:', err);
      return false;
    }
  };

  const handleArtworkRestored = (restored) => {
    if (!restored || !restored._id) return;
    setArtworks(prev => prev.map(art => art._id === restored._id ? restored : art));
    setFilteredArtworks(prev => prev.map(art => art._id === restored._id ? restored : art));
    showSuccessNotification('הגרסה שוחזרה בהצלחה!');
  };

  const pageTitles = {
    dashboard: 'דף בית',
    artworks: 'יצירות',
    'internal-tracking': 'מעקב פנימי',
    new: 'יצירה חדשה',
    sync: 'סנכרון מוורדפרס',
    categories: 'קטגוריות',
    analytics: 'Analytics',
    tasks: 'משימות',
    calendar: 'לוח שנה',
    ai: 'AI Assistant',
    'ai-reasoning': 'AI Reasoning',
    'ai-training': 'AI Training',
    'image-generator': 'Image Generator',
    'image-analyzer': 'Image Analyzer',
    instagram: 'אינסטגרם',
    clients: 'לקוחות / אספנים',
    passwords: 'ניהול ססמאות',
    'artwork-analyzer': 'ניתוח והערכת מחיר',
    'museum-search': 'חיפוש במוזיאונים',
    'gallery-locations': 'מיקומי גלריות',
    'web-scraper': 'Web Scraping',
    'google-storage': 'אחסון בענן',
    'useful-links': 'לינקים שימושיים',
    'page-content': 'תוכן דף באתר',
    settings: 'הגדרות'
  };
  const currentPageTitle = pageTitles[activeTab] || activeTab;

  const showSuccessNotification = React.useCallback((message) => {
    console.log('🎉 showSuccessNotification נקרא עם:', message);
    console.log('📢 מציב successMessage ל:', message);
    
    // עדכון מיידי של ה-state
    setSuccessMessage(message);
    
    // וידוא שההודעה מוצגת
    setTimeout(() => {
      const notificationElement = document.getElementById('success-notification');
      if (notificationElement) {
        console.log('✅ ההודעה נמצאה ב-DOM');
      } else {
        console.warn('⚠️ ההודעה לא נמצאה ב-DOM!');
      }
    }, 100);
    
    setTimeout(() => {
      console.log('⏰ מסיר את ההודעה אחרי 5 שניות');
      setSuccessMessage(null);
    }, 5000);
  }, []);

  const handleSyncFromWP = async () => {
    const confirm = window.confirm("האם אתה בטוח שברצונך לסנכרן את כל היצירות מוורדפרס? זה יעדכן את כל היצירות במסד הנתונים.");
    if (!confirm) return;

    setIsSyncing(true);
    setSyncStatus('מסנכרן...');
    
    try {
      const result = await syncFromWordPress();
      setSyncStatus(`✅ סנכרון הושלם: ${result.synced} יצירות, ${result.inserted} חדשות, ${result.updated} עודכנו`);
      notifySyncComplete(result);
      
      // רענון רשימת היצירות אחרי הסנכרון
      const data = await getArtworks();
      setArtworks(data);
      setFilteredArtworks(data);
    } catch (err) {
      setSyncStatus(`❌ שגיאה בסנכרון: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncStatus(''), 5000);
    }
  };

  return (
    <div className="crm-app">
      <header className="crm-topbar">
        <div className="crm-topbar__left">
          <button
            type="button"
            className="crm-topbar__menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="תפריט"
            aria-expanded={mobileMenuOpen}
          >
            <span className="crm-topbar__menu-icon" aria-hidden="true">☰</span>
          </button>
          <img
            src="https://ebartocp.com/wp-content/uploads/2025/12/Gemini_Generated_Image_2c0rma2c0rma2c0r-scaled.webp"
            alt="EB Art"
            className="crm-topbar__logo"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <div className="crm-topbar__title">
            <h1 className="crm-topbar__heading">ניהול יצירות</h1>
            <span className="crm-topbar__subtitle">Artwork Management</span>
          </div>
        </div>
        <div className="crm-topbar__right">
          <DarkModeToggle />
        </div>
      </header>

      <div className="crm-body">
        <div
          className={`crm-sidebar-backdrop ${mobileMenuOpen ? 'crm-sidebar-backdrop--open' : ''}`}
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
        <CRMSidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          artworksCount={filteredArtworks.length}
          mobileOpen={mobileMenuOpen}
          onMobileClose={() => setMobileMenuOpen(false)}
        />
        <main className="crm-main">

      {/* Success Notification */}
      {successMessage && (
        <div 
          id="success-notification"
          className="crm-toast crm-toast--success"
        >
          <span className="crm-toast__icon">✓</span>
          <span>{successMessage}</span>
        </div>
      )}
      
      {/* Debug - רק לפיתוח */}
      {process.env.NODE_ENV === 'development' && successMessage && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          background: '#333',
          color: 'white',
          padding: '0.5rem',
          borderRadius: '4px',
          fontSize: '0.8rem',
          zIndex: 99998
        }}>
          Debug: successMessage = {successMessage}
        </div>
      )}

      <div className="tab-content crm-main-content">
        <header className="crm-page-header">

        </header>
        {/* Page Content (Website) Tab */}
        <div className={`tab-panel ${activeTab === 'page-content' ? 'active' : ''}`}>
          <PageContentManager />
        </div>

        {/* Dashboard Tab - דף בית */}
        <div className={`tab-panel ${activeTab === 'dashboard' ? 'active' : ''}`}>
          <section className="home-page" aria-label="דף בית">
            <InstagramProfileCard />
          </section>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">📊 סטטיסטיקות</h2>
            </div>
            <Analytics artworks={artworks} />
          </div>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">📈 גרף סטטוס מכירה</h2>
            </div>
            <SaleStatusChart artworks={artworks} />
          </div>
        </div>

        {/* Artworks Tab */}
        <div className={`tab-panel ${activeTab === 'artworks' ? 'active' : ''}`}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">🖼️ ניהול יצירות</h2>
              <ExportButton />
            </div>
            
            {/* חיפוש וסינון */}
            <div className="search-filter-section">
              <div className="search-input-wrapper">
                <label className="form-label" style={{ marginBottom: '0.5rem', display: 'block' }}>
                  🔍 חיפוש
                </label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="חפש לפי כותרת, אמן, מספר קטלוגי, תיאור..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ maxWidth: '500px' }}
                />
              </div>

              <div className="filter-grid">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">סטטוס מכירה</label>
                  <select 
                    className="form-select"
                    value={filter} 
                    onChange={e => setFilter(e.target.value)}
                  >
                    <option value="הכל">הכל</option>
                    <option value="זמין למכירה">זמין למכירה</option>
                    <option value="נמכר">נמכר</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">קטגוריה</label>
                  <select 
                    className="form-select"
                    value={filterCategory} 
                    onChange={e => setFilterCategory(e.target.value)}
                  >
                    <option value="הכל">הכל</option>
                    {Array.from(new Set(artworks.flatMap(a => 
                      (a.categories || []).map(c => typeof c === 'object' ? c.name : c)
                    ))).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">מטבע</label>
                  <select 
                    className="form-select"
                    value={filterCurrency} 
                    onChange={e => setFilterCurrency(e.target.value)}
                  >
                    <option value="הכל">הכל</option>
                    {Array.from(new Set(artworks.map(a => a.currency).filter(Boolean))).map(curr => (
                      <option key={curr} value={curr}>{curr}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">שנה</label>
                  <input
                    className="form-input"
                    type="text"
                    placeholder="לדוגמה: 2024"
                    value={filterYear}
                    onChange={e => setFilterYear(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">מחיר מינימלי</label>
                  <input
                    className="form-input"
                    type="number"
                    placeholder="0"
                    value={filterPriceRange.min}
                    onChange={e => setFilterPriceRange({ ...filterPriceRange, min: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">מחיר מקסימלי</label>
                  <input
                    className="form-input"
                    type="number"
                    placeholder="999999"
                    value={filterPriceRange.max}
                    onChange={e => setFilterPriceRange({ ...filterPriceRange, max: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">מיין לפי</label>
                  <select 
                    className="form-select"
                    value={sortBy} 
                    onChange={e => setSortBy(e.target.value)}
                  >
                    <option value="date">תאריך</option>
                    <option value="title">כותרת</option>
                    <option value="price">מחיר</option>
                    <option value="year">שנה</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">סדר</label>
                  <select 
                    className="form-select"
                    value={sortOrder} 
                    onChange={e => setSortOrder(e.target.value)}
                  >
                    <option value="desc">יורד</option>
                    <option value="asc">עולה</option>
                  </select>
                </div>
              </div>

              <div className="filter-actions">
                <div className="view-mode-toggle">
                  <button
                    className={`btn ${artworksViewMode === 'cards' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setArtworksViewMode('cards')}
                    title="תצוגת כרטיסים - כל הנתונים בצורה ברורה"
                  >
                    📋 כרטיסים
                  </button>
                  <button
                    className={`btn ${artworksViewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setArtworksViewMode('table')}
                    title="תצוגת טבלה"
                  >
                    📊 טבלה
                  </button>
                </div>
                <button 
                  className="btn btn-secondary"
                  onClick={() => {
                    setSearchQuery('');
                    setFilter('הכל');
                    setFilterCategory('הכל');
                    setFilterCurrency('הכל');
                    setFilterYear('');
                    setFilterPriceRange({ min: '', max: '' });
                    setSortBy('date');
                    setSortOrder('desc');
                  }}
                  style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}
                >
                  🗑️ נקה סינון
                </button>
                <span className="results-count">
                  מציג <strong>{filteredArtworks.length}</strong> מתוך <strong>{artworks.length}</strong> יצירות
                </span>
              </div>
            </div>
            
            {filteredArtworks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🖼️</div>
                <div className="empty-state-text">אין יצירות להצגה</div>
                <div className="empty-state-subtext">נסה לשנות את הפילטר או להוסיף יצירה חדשה</div>
              </div>
            ) : artworksViewMode === 'cards' ? (
              <div className="artworks-cards-grid">
                {filteredArtworks.map(art => (
                  <ArtworkCard
                    key={art._id}
                    artwork={art}
                    onDelete={handleDelete}
                    onUpdate={handleUpdate}
                    onSuccess={showSuccessNotification}
                    onRestored={handleArtworkRestored}
                  />
                ))}
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>תמונה</th>
                      <th>כותרת</th>
                      <th>סטטוס פרסום</th>
                      <th>מחיר</th>
                      <th>סטטוס מכירה</th>
                      <th>קטגוריות</th>
                      <th>מידות</th>
                      <th>שנה</th>
                      <th>מטבע</th>
                      <th>מספר קטלוגי</th>
                      <th>מיקום</th>
                      <th>הערות</th>
                      <th>פעולות</th>
                    </tr>
                    <tr className="filter-row">
                      <th colSpan="3" style={{ textAlign: 'right', paddingRight: '1rem' }}>
                        <div className="table-filter-section-label">
                          🔍 סינון מהיר
                        </div>
                      </th>
                      <th>
                        <div className="table-filter">
                          <div className="table-filter-label">💰 מחיר</div>
                          <input
                            type="number"
                            placeholder="מ-"
                            className="table-filter-input"
                            value={filterPriceRange.min}
                            onChange={e => setFilterPriceRange({ ...filterPriceRange, min: e.target.value })}
                          />
                          <input
                            type="number"
                            placeholder="עד"
                            className="table-filter-input"
                            value={filterPriceRange.max}
                            onChange={e => setFilterPriceRange({ ...filterPriceRange, max: e.target.value })}
                          />
                        </div>
                      </th>
                      <th>
                        <div className="table-filter">
                          <div className="table-filter-label">📊 סטטוס</div>
                          <select 
                            className="table-filter-select"
                            value={filter} 
                            onChange={e => setFilter(e.target.value)}
                          >
                            <option value="הכל">הכל</option>
                            <option value="זמין למכירה">זמין למכירה</option>
                            <option value="נמכר">נמכר</option>
                          </select>
                        </div>
                      </th>
                      <th>
                        <div className="table-filter">
                          <div className="table-filter-label">📁 קטגוריה</div>
                          <select 
                            className="table-filter-select"
                            value={filterCategory} 
                            onChange={e => setFilterCategory(e.target.value)}
                          >
                            <option value="הכל">הכל</option>
                            {Array.from(new Set(artworks.flatMap(a => 
                              (a.categories || []).map(c => typeof c === 'object' ? c.name : c)
                            ))).map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>
                      </th>
                      <th colSpan="6" style={{ textAlign: 'left', paddingLeft: '1rem' }}>
                        {(filter !== 'הכל' || filterCategory !== 'הכל' || filterPriceRange.min || filterPriceRange.max) && (
                          <button
                            className="btn btn-secondary"
                            onClick={() => {
                              setFilter('הכל');
                              setFilterCategory('הכל');
                              setFilterPriceRange({ min: '', max: '' });
                            }}
                            style={{ 
                              fontSize: '0.8rem', 
                              padding: '0.4rem 0.8rem',
                              marginTop: '1.5rem'
                            }}
                          >
                            🗑️ נקה סינון
                          </button>
                        )}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredArtworks.map(art => (
                      <ArtworkRow 
                        key={art._id} 
                        artwork={art} 
                        onDelete={handleDelete} 
                        onUpdate={handleUpdate}
                        onSuccess={showSuccessNotification}
                        onRestored={handleArtworkRestored}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Internal Tracking Tab */}
        <div className={`tab-panel ${activeTab === 'internal-tracking' ? 'active' : ''}`}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">📋 מעקב פנימי ליצירות</h2>
            </div>
            <div style={{ padding: '1.5rem' }}>
              <InternalTrackingTable
                artworks={artworks}
                onArtworksUpdate={(next) => {
                  setArtworks(next);
                  setFilteredArtworks(next);
                }}
              />
            </div>
          </div>
        </div>

        {/* New Artwork Tab */}
        <div className={`tab-panel ${activeTab === 'new' ? 'active' : ''}`}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">➕ יצירה חדשה</h2>
            </div>
            <NewArtworkForm onCreated={art => {
              setArtworks(prev => [art, ...prev]);
              setFilteredArtworks(prev => [art, ...prev]);
              notifyNewArtwork(art.title);
              setActiveTab('artworks');
            }} />
          </div>
        </div>

        {/* Sync Tab */}
        <div className={`tab-panel ${activeTab === 'sync' ? 'active' : ''}`}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">🔄 סנכרון מוורדפרס</h2>
            </div>
            <div style={{ padding: '1.5rem' }}>
              <p style={{ marginBottom: '1.5rem', color: '#666', lineHeight: '1.6' }}>
                סנכרון מוורדפרס יביא את כל היצירות מהוורדפרס ויעדכן את מסד הנתונים.
                זה יכול לקחת כמה רגעים בהתאם למספר היצירות.
              </p>
              
              <button 
                className="btn btn-primary"
                onClick={handleSyncFromWP} 
                disabled={isSyncing}
                style={{ marginBottom: '1rem' }}
              >
                {isSyncing ? (
                  <>
                    <span className="spinner"></span>
                    מסנכרן...
                  </>
                ) : (
                  <>
                    🔄 סנכרן מוורדפרס
                  </>
                )}
              </button>

              {syncStatus && (
                <div className={`sync-status ${syncStatus.includes('✅') ? 'success' : syncStatus.includes('❌') ? 'error' : 'info'}`}>
                  {syncStatus}
                </div>
              )}

              {artworks.length > 0 && (
                <div style={{ marginTop: '2rem', padding: '1rem', background: '#f8f9fa', borderRadius: '6px' }}>
                  <h3 style={{ marginBottom: '0.5rem', fontSize: '1.1rem' }}>סטטוס נוכחי:</h3>
                  <p style={{ color: '#666', margin: 0 }}>
                    יש כרגע <strong>{artworks.length}</strong> יצירות במסד הנתונים
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Categories Tab */}
        <div className={`tab-panel ${activeTab === 'categories' ? 'active' : ''}`}>
          <CategoriesManager />
        </div>

        {/* Clients Tab (CRM) */}
        <div className={`tab-panel ${activeTab === 'clients' ? 'active' : ''}`}>
          <ClientsManager />
        </div>

        {/* Analytics Tab */}
        <div className={`tab-panel ${activeTab === 'analytics' ? 'active' : ''}`}>
          <AnalyticsDashboard />
        </div>

        {/* Tasks Tab */}
        <div className={`tab-panel ${activeTab === 'tasks' ? 'active' : ''}`}>
          <div className="card">
            <TasksBoard />
          </div>
        </div>

        {/* Calendar Tab */}
        <div className={`tab-panel ${activeTab === 'calendar' ? 'active' : ''}`}>
          <div className="card">
            <Calendar />
          </div>
        </div>

        {/* AI Chat Tab */}
        <div className={`tab-panel ${activeTab === 'ai' ? 'active' : ''}`}>
          <div className="card" style={{ padding: 0 }}>
            <AIChat />
          </div>
        </div>

        {/* AI Reasoning Tab */}
        <div className={`tab-panel ${activeTab === 'ai-reasoning' ? 'active' : ''}`}>
          <div className="card" style={{ padding: 0 }}>
            <AIChatReasoning />
          </div>
        </div>

        {/* AI Training Tab */}
        <div className={`tab-panel ${activeTab === 'ai-training' ? 'active' : ''}`}>
          <AITraining />
        </div>

        {/* Image Generator Tab */}
        <div className={`tab-panel ${activeTab === 'image-generator' ? 'active' : ''}`}>
          <div className="card">
            <ImageGenerator />
          </div>
        </div>

        {/* Image Analyzer Tab */}
        <div className={`tab-panel ${activeTab === 'image-analyzer' ? 'active' : ''}`}>
          <div className="card">
            <ImageAnalyzer />
          </div>
        </div>

        {/* Instagram Feed Tab */}
        <div className={`tab-panel ${activeTab === 'instagram' ? 'active' : ''}`}>
          <InstagramFeed />
        </div>

        {/* Password Manager Tab */}
        <div className={`tab-panel ${activeTab === 'passwords' ? 'active' : ''}`}>
          <div className="card" style={{ padding: 0 }}>
            <PasswordManager />
          </div>
        </div>

        {/* Artwork Analyzer Tab */}
        <div className={`tab-panel ${activeTab === 'artwork-analyzer' ? 'active' : ''}`}>
          <ArtworkAnalyzer />
        </div>

        {/* Museum Search Tab */}
        <div className={`tab-panel ${activeTab === 'museum-search' ? 'active' : ''}`}>
          <MuseumSearch />
        </div>

        {/* Gallery Locations Tab */}
        <div className={`tab-panel ${activeTab === 'gallery-locations' ? 'active' : ''}`}>
          <GalleryLocations />
        </div>

        {/* Web Scraper Tab */}
        <div className={`tab-panel ${activeTab === 'web-scraper' ? 'active' : ''}`}>
          <WebScraper />
        </div>

        {/* Google Storage Tab */}
        <div className={`tab-panel ${activeTab === 'google-storage' ? 'active' : ''}`}>
          <GoogleStorage />
        </div>

        {/* Useful Links Tab */}
        <div className={`tab-panel ${activeTab === 'useful-links' ? 'active' : ''}`}>
          <UsefulLinks />
        </div>

        {/* Settings Tab */}
        <div className={`tab-panel ${activeTab === 'settings' ? 'active' : ''}`}>
          <Settings />
        </div>
      </div>
        </main>
      </div>
    </div>
  );
}

export default App;
