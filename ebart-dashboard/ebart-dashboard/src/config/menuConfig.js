/**
 * Shared navigation config for CRM sidebar (and optional mega menu).
 * Single source of truth for all app routes.
 */
export const getMenuCategories = (artworksCount = 0) => [
  {
    id: 'main',
    label: 'ראשי',
    icon: '📊',
    items: [
      { id: 'dashboard', label: 'דף בית', icon: '🏠' },
      { id: 'page-content', label: 'תוכן דף באתר', icon: '🌐' }
    ]
  },
  {
    id: 'artworks',
    label: 'יצירות',
    icon: '🖼️',
    items: [
      { id: 'artworks', label: `יצירות (${artworksCount})`, icon: '🖼️' },
      { id: 'internal-tracking', label: 'מעקב פנימי', icon: '📋' },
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
    icon: '📈',
    items: [
      { id: 'analytics', label: 'Analytics', icon: '📊' }
    ]
  },
  {
    id: 'organization',
    label: 'ארגון',
    icon: '📋',
    items: [
      { id: 'clients', label: 'לקוחות / אספנים', icon: '👥' },
      { id: 'tasks', label: 'משימות', icon: '📋' },
      { id: 'calendar', label: 'לוח שנה', icon: '📅' }
    ]
  },
  {
    id: 'ai',
    label: 'AI',
    icon: '🤖',
    items: [
      { id: 'ai', label: 'AI Assistant', icon: '🤖' },
      { id: 'ai-reasoning', label: 'AI Reasoning', icon: '🧠' },
      { id: 'ai-training', label: 'AI Training', icon: '🎓' },
      { id: 'image-generator', label: 'Image Generator', icon: '🎨' },
      { id: 'image-analyzer', label: 'Image Analyzer', icon: '🔍' }
    ]
  },
  {
    id: 'social',
    label: 'רשתות',
    icon: '📱',
    items: [
      { id: 'instagram', label: 'אינסטגרם', icon: '📷' }
    ]
  },
  {
    id: 'security',
    label: 'אבטחה',
    icon: '🔐',
    items: [
      { id: 'passwords', label: 'ניהול ססמאות', icon: '🔐' }
    ]
  },
  {
    id: 'settings',
    label: 'הגדרות',
    icon: '⚙️',
    items: [
      { id: 'settings', label: 'הגדרות מערכת', icon: '⚙️' }
    ]
  },
  {
    id: 'tools',
    label: 'כלים',
    icon: '🛠️',
    items: [
      { id: 'useful-links', label: 'לינקים שימושיים', icon: '🔗' },
      { id: 'web-scraper', label: 'Web Scraping', icon: '🕷️' }
    ]
  }
];
