import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';

const STORAGE_KEY = 'ebart_notification_settings';

const DEFAULT_SETTINGS = {
  enabled: true,
  syncComplete: true,
  newArtwork: true,
  upcomingTask: true,
  clientLinked: true,
  realTime: true,
  sound: false,
  position: 'top-left',
  artworkVersioning: true // ניהול גרסאות ליצירה - שמירת snapshot אוטומטית
};

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.warn('Failed to load notification settings:', e);
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      console.warn('Failed to save notification settings:', e);
    }
  }, [settings]);

  const updateSettings = useCallback((updates) => {
    setSettings(prev => ({ ...prev, ...updates }));
  }, []);

  const notify = useCallback((type, message, options = {}) => {
    if (!settings.enabled) return;

    const typeEnabled = settings[type];
    if (typeEnabled === false) return;

    const config = {
      position: settings.position || 'top-left',
      autoClose: options.autoClose ?? 4000,
      hideProgressBar: false,
      closeOnClick: true,
      rtl: true,
      ...options
    };

    switch (options.variant || 'info') {
      case 'success':
        toast.success(message, config);
        break;
      case 'error':
        toast.error(message, config);
        break;
      case 'warning':
        toast.warning(message, config);
        break;
      default:
        toast.info(message, config);
    }
  }, [settings.enabled, settings.position]);

  const notifySyncComplete = useCallback((result) => {
    if (!settings.syncComplete) return;
    const msg = `סנכרון הושלם: ${result?.synced ?? 0} יצירות, ${result?.inserted ?? 0} חדשות, ${result?.updated ?? 0} עודכנו`;
    notify('syncComplete', msg, { variant: 'success' });
  }, [settings.syncComplete, notify]);

  const notifyNewArtwork = useCallback((title) => {
    if (!settings.newArtwork) return;
    notify('newArtwork', `יצירה חדשה נוספה: ${title || 'ללא כותרת'}`, { variant: 'success' });
  }, [settings.newArtwork, notify]);

  const notifyUpcomingTask = useCallback((taskTitle, dueDate) => {
    if (!settings.upcomingTask) return;
    const dateStr = dueDate ? new Date(dueDate).toLocaleDateString('he-IL') : '';
    notify('upcomingTask', `משימה קרובה: ${taskTitle}${dateStr ? ` (${dateStr})` : ''}`, { variant: 'warning', autoClose: 6000 });
  }, [settings.upcomingTask, notify]);

  const notifyClientLinked = useCallback((artworkTitle, clientName) => {
    if (!settings.clientLinked) return;
    notify('clientLinked', `יצירה "${artworkTitle || 'ללא כותרת'}" שויכה ללקוח ${clientName}`, { variant: 'success' });
  }, [settings.clientLinked, notify]);

  const value = {
    settings,
    updateSettings,
    notify,
    notifySyncComplete,
    notifyNewArtwork,
    notifyUpcomingTask,
    notifyClientLinked
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return ctx;
}
