import React, { useState, useRef, useEffect } from 'react';
import './MegaMenu.css';

const MegaMenu = ({ activeTab, setActiveTab, artworksCount = 0 }) => {
  const [activeCategory, setActiveCategory] = useState(null);
  const [focusedIndex, setFocusedIndex] = useState({ category: -1, item: -1 });
  const menuRef = useRef(null);
  const categoryRefs = useRef([]);
  const itemRefs = useRef([]);
  const closeTimeoutRef = useRef(null);

  const menuCategories = [
    {
      id: 'main',
      label: 'ראשי',
      ariaLabel: 'תפריט ראשי',
      icon: '🏠',
      tabs: [
        { id: 'dashboard', label: 'דף בית', icon: '🏠' },
        { id: 'page-content', label: 'תוכן דף באתר', icon: '🌐' }
      ]
    },
    {
      id: 'artworks',
      label: 'יצירות',
      ariaLabel: 'יצירות ואמנות',
      icon: '🖼️',
      tabs: [
        { id: 'artworks', label: `יצירות (${artworksCount})`, icon: '🖼️' },
        { id: 'new', label: 'יצירה חדשה', icon: '➕' },
        { id: 'categories', label: 'קטגוריות', icon: '📁' },
        { id: 'sync', label: 'סנכרון', icon: '🔄' },
        { id: 'artwork-analyzer', label: 'ניתוח והערכת מחיר', icon: '🔍' },
        { id: 'museum-search', label: 'חיפוש במוזיאונים', icon: '🏛️' },
        { id: 'gallery-locations', label: 'מיקומי גלריות', icon: '📍' },
        { id: 'google-storage', label: 'אחסון בענן', icon: '☁️' }
      ]
    },
    {
      id: 'analytics',
      label: 'ניתוח',
      ariaLabel: 'ניתוח ואנליטיקה',
      icon: '📊',
      tabs: [
        { id: 'analytics', label: 'Analytics', icon: '📊' }
      ]
    },
    {
      id: 'organization',
      label: 'ארגון',
      ariaLabel: 'ארגון ומשימות',
      icon: '📋',
      tabs: [
        { id: 'tasks', label: 'משימות', icon: '📋' },
        { id: 'calendar', label: 'לוח שנה', icon: '📅' }
      ]
    },
    {
      id: 'ai',
      label: 'AI',
      ariaLabel: 'כלים מבוססי בינה מלאכותית',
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
      ariaLabel: 'רשתות חברתיות',
      icon: '📱',
      tabs: [
        { id: 'instagram', label: 'אינסטגרם', icon: '📷' }
      ]
    },
    {
      id: 'security',
      label: 'אבטחה',
      ariaLabel: 'אבטחה וססמאות',
      icon: '🔐',
      tabs: [
        { id: 'passwords', label: 'ניהול ססמאות', icon: '🔐' }
      ]
    },
    {
      id: 'tools',
      label: 'כלים',
      ariaLabel: 'כלים ולינקים',
      icon: '🛠️',
      tabs: [
        { id: 'useful-links', label: 'לינקים שימושיים', icon: '🔗' },
        { id: 'web-scraper', label: 'Web Scraping', icon: '🕷️' }
      ]
    }
  ];

  const clearCloseTimeout = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const scheduleClose = () => {
    clearCloseTimeout();
    closeTimeoutRef.current = setTimeout(() => {
      setActiveCategory(null);
      setFocusedIndex({ category: -1, item: -1 });
    }, 200);
  };

  useEffect(() => {
    return clearCloseTimeout;
  }, []);

  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    setActiveCategory(null);
    setFocusedIndex({ category: -1, item: -1 });
  };

  const handleCategoryEnter = (categoryId, index) => {
    clearCloseTimeout();
    setActiveCategory(categoryId);
    setFocusedIndex({ category: index, item: -1 });
  };

  const handleCategoryLeave = () => {
    scheduleClose();
  };

  const handleCategoryClick = (categoryId, index, e) => {
    e.preventDefault();
    if (activeCategory === categoryId) {
      setActiveCategory(null);
      setFocusedIndex({ category: -1, item: -1 });
    } else {
      handleCategoryEnter(categoryId, index);
    }
  };

  const handleKeyDown = (e) => {
    const totalCategories = menuCategories.length;
    const activeCat = menuCategories.find(c => c.id === activeCategory);
    const totalItems = activeCat ? activeCat.tabs.length : 0;

    // Escape - close dropdown and return focus to category button
    if (e.key === 'Escape') {
      e.preventDefault();
      const catToFocus = focusedIndex.category;
      setActiveCategory(null);
      setFocusedIndex({ category: -1, item: -1 });
      setTimeout(() => {
        if (catToFocus >= 0 && categoryRefs.current[catToFocus]) {
          categoryRefs.current[catToFocus].focus();
        }
      }, 0);
      return;
    }

    // Arrow Left (RTL: next category)
    if (e.key === 'ArrowLeft' && focusedIndex.item === -1) {
      e.preventDefault();
      const next = Math.min(focusedIndex.category + 1, totalCategories - 1);
      setFocusedIndex({ category: next, item: -1 });
      setActiveCategory(menuCategories[next].id);
      categoryRefs.current[next]?.focus();
      return;
    }

    // Arrow Right (RTL: prev category)
    if (e.key === 'ArrowRight' && focusedIndex.item === -1) {
      e.preventDefault();
      const prev = Math.max(focusedIndex.category - 1, 0);
      setFocusedIndex({ category: prev, item: -1 });
      setActiveCategory(menuCategories[prev].id);
      categoryRefs.current[prev]?.focus();
      return;
    }

    // Arrow Down or Enter on category - open and focus first item
    if ((e.key === 'ArrowDown' || e.key === 'Enter') && focusedIndex.item === -1 && activeCat) {
      e.preventDefault();
      if (totalItems > 0) {
        setFocusedIndex(prev => ({ ...prev, item: 0 }));
        setTimeout(() => itemRefs.current[0]?.focus(), 50);
      }
      return;
    }

    // Arrow Down in dropdown - next item
    if (e.key === 'ArrowDown' && focusedIndex.item >= 0) {
      e.preventDefault();
      const nextItem = Math.min(focusedIndex.item + 1, totalItems - 1);
      setFocusedIndex(prev => ({ ...prev, item: nextItem }));
      itemRefs.current[nextItem]?.focus();
      return;
    }

    // Arrow Up in dropdown - prev item
    if (e.key === 'ArrowUp' && focusedIndex.item >= 0) {
      e.preventDefault();
      if (focusedIndex.item === 0) {
        setFocusedIndex(prev => ({ ...prev, item: -1 }));
        categoryRefs.current[focusedIndex.category]?.focus();
      } else {
        const prevItem = focusedIndex.item - 1;
        setFocusedIndex(prev => ({ ...prev, item: prevItem }));
        itemRefs.current[prevItem]?.focus();
      }
      return;
    }

    // Enter on item - activate
    if (e.key === 'Enter' && focusedIndex.item >= 0 && activeCat?.tabs[focusedIndex.item]) {
      e.preventDefault();
      handleTabClick(activeCat.tabs[focusedIndex.item].id);
      return;
    }
  };

  return (
    <nav
      className="mega-menu-container"
      ref={menuRef}
      aria-label="תפריט ניווט ראשי"
      onMouseLeave={handleCategoryLeave}
    >
      <ul
        className="mega-menu-main"
        role="menubar"
        aria-orientation="horizontal"
        onKeyDown={handleKeyDown}
      >
        {menuCategories.map((category, catIndex) => {
          const isActive = activeCategory === category.id;
          const hasActiveTab = category.tabs.some(tab => tab.id === activeTab);
          const dropdownId = `mega-menu-dropdown-${category.id}`;

          return (
            <li
              key={category.id}
              className={`mega-menu-category ${isActive ? 'active' : ''} ${hasActiveTab ? 'has-active-tab' : ''}`}
              role="none"
              onMouseEnter={() => handleCategoryEnter(category.id, catIndex)}
            >
              <div
                ref={el => { categoryRefs.current[catIndex] = el; }}
                role="menuitem"
                aria-haspopup="true"
                aria-expanded={isActive}
                aria-controls={isActive ? dropdownId : undefined}
                aria-label={category.ariaLabel || category.label}
                tabIndex={focusedIndex.category === catIndex || (focusedIndex.category === -1 && catIndex === 0) ? 0 : -1}
                className="category-header"
                onClick={(e) => handleCategoryClick(category.id, catIndex, e)}
              >
                <span className="category-icon" aria-hidden="true">{category.icon}</span>
                <span className="category-label">{category.label}</span>
                <span className="dropdown-arrow" aria-hidden="true">▼</span>
              </div>

              {isActive && (
                <div
                  id={dropdownId}
                  className="mega-menu-dropdown"
                  role="menu"
                  aria-label={category.label}
                  onMouseEnter={clearCloseTimeout}
                  onMouseLeave={scheduleClose}
                >
                  <div className="dropdown-content">
                    {category.tabs.map((tab, tabIndex) => (
                      <div
                        key={tab.id}
                        ref={el => { itemRefs.current[tabIndex] = el; }}
                        role="menuitem"
                        tabIndex={focusedIndex.item === tabIndex ? 0 : -1}
                        className={`dropdown-item ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => handleTabClick(tab.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleTabClick(tab.id);
                          }
                        }}
                        aria-current={activeTab === tab.id ? 'page' : undefined}
                      >
                        <span className="item-icon" aria-hidden="true">{tab.icon}</span>
                        <span className="item-label">{tab.label}</span>
                        {activeTab === tab.id && (
                          <span className="item-indicator" aria-hidden="true">●</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default MegaMenu;
