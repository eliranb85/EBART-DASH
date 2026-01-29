import React, { useState } from 'react';
import './MegaMenu.css';

const MegaMenu = ({ activeTab, setActiveTab, artworksCount = 0 }) => {
  const [activeCategory, setActiveCategory] = useState(null);

  const menuCategories = [
    {
      id: 'main',
      label: 'ראשי',
      icon: '🏠',
      tabs: [
        { id: 'dashboard', label: 'דשבורד', icon: '📊' }
      ]
    },
    {
      id: 'artworks',
      label: 'יצירות',
      icon: '🖼️',
      tabs: [
        { id: 'artworks', label: `יצירות (${artworksCount})`, icon: '🖼️' },
        { id: 'new', label: 'יצירה חדשה', icon: '➕' },
        { id: 'categories', label: 'קטגוריות', icon: '📁' },
        { id: 'sync', label: 'סנכרון', icon: '🔄' },
        { id: 'artwork-analyzer', label: 'ניתוח והערכת מחיר', icon: '🔍' },
        { id: 'museum-search', label: 'חיפוש במוזיאונים', icon: '🏛️' },
        { id: 'web-scraper', label: 'Web Scraping', icon: '🕷️' },
        { id: 'google-storage', label: 'אחסון בענן', icon: '☁️' }
      ]
    },
    {
      id: 'analytics',
      label: 'ניתוח',
      icon: '📊',
      tabs: [
        { id: 'analytics', label: 'Analytics', icon: '📊' }
      ]
    },
    {
      id: 'organization',
      label: 'ארגון',
      icon: '📋',
      tabs: [
        { id: 'tasks', label: 'משימות', icon: '📋' },
        { id: 'calendar', label: 'לוח שנה', icon: '📅' }
      ]
    },
    {
      id: 'ai',
      label: 'AI',
      icon: '🤖',
      tabs: [
        { id: 'ai', label: 'AI Assistant', icon: '🤖' },
        { id: 'ai-reasoning', label: 'AI Reasoning', icon: '🧠' },
        { id: 'ai-training', label: 'AI Training', icon: '🎓' },
        { id: 'image-generator', label: 'Image Generator', icon: '🎨' },
        { id: 'image-analyzer', label: 'Image Analyzer', icon: '🔍' }
      ]
    },
    {
      id: 'social',
      label: 'רשתות חברתיות',
      icon: '📱',
      tabs: [
        { id: 'instagram', label: 'אינסטגרם', icon: '📷' }
      ]
    },
    {
      id: 'security',
      label: 'אבטחה',
      icon: '🔐',
      tabs: [
        { id: 'passwords', label: 'ניהול ססמאות', icon: '🔐' }
      ]
    }
  ];

  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    setActiveCategory(null);
  };

  const handleCategoryHover = (categoryId) => {
    setActiveCategory(categoryId);
  };

  const handleMouseLeave = (e) => {
    // בדוק אם ה-mouse עובר לתפריט הנפתח
    const dropdown = e.currentTarget.querySelector('.mega-menu-dropdown');
    const relatedTarget = e.relatedTarget;
    
    // בדוק ש-relatedTarget הוא Node לפני קריאה ל-contains
    if (dropdown && relatedTarget && relatedTarget instanceof Node && dropdown.contains(relatedTarget)) {
      return; // עזר ממחלקה לעבר התפריט הנפתח - אל תסגור
    }
    
    // סגירת התפריט אחרי עזיבה קצרה
    setTimeout(() => {
      setActiveCategory(null);
    }, 200);
  };

  return (
    <div 
      className="mega-menu-container"
      onMouseLeave={handleMouseLeave}
    >
      <ul className="mega-menu-main">
        {menuCategories.map((category) => {
          // התפריט יופיע רק אם הקטגוריה במצב hover פעיל, לא בגלל טאב פעיל
          const isActive = activeCategory === category.id;
          const hasActiveTab = category.tabs.some(tab => tab.id === activeTab);
          
          return (
            <li
              key={category.id}
              className={`mega-menu-category ${isActive ? 'active' : ''} ${hasActiveTab ? 'has-active-tab' : ''}`}
              onMouseEnter={() => handleCategoryHover(category.id)}
            >
              <div className="category-header">
                <span className="category-icon">{category.icon}</span>
                <span className="category-label">{category.label}</span>
                <span className="dropdown-arrow">▼</span>
              </div>
              
              {isActive && (
                <div 
                  className="mega-menu-dropdown"
                  onMouseEnter={() => setActiveCategory(category.id)}
                >
                  <div className="dropdown-content">
                    {category.tabs.map((tab) => (
                      <div
                        key={tab.id}
                        className={`dropdown-item ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => handleTabClick(tab.id)}
                      >
                        <span className="item-icon">{tab.icon}</span>
                        <span className="item-label">{tab.label}</span>
                        {activeTab === tab.id && <span className="item-indicator">●</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default MegaMenu;

