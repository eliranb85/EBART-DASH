import React, { useState } from 'react';
import { useNotifications } from '../contexts/NotificationContext';
import './Settings.css';

function Settings() {
  const { settings, updateSettings } = useNotifications();
  const [saved, setSaved] = useState(false);

  const handleChange = (key, value) => {
    updateSettings({ [key]: value });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="settings-page">
      <h2>⚙️ הגדרות</h2>

      <div className="settings-section card">
        <h3>🔔 התראות</h3>
        <p className="settings-desc">בחר אילו התראות להציג במערכת</p>

        <div className="settings-list">
          <label className="settings-toggle">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => handleChange('enabled', e.target.checked)}
            />
            <span>הפעל התראות</span>
          </label>

          <label className="settings-toggle">
            <input
              type="checkbox"
              checked={settings.syncComplete}
              onChange={(e) => handleChange('syncComplete', e.target.checked)}
              disabled={!settings.enabled}
            />
            <span>סיום סנכרון מוורדפרס</span>
          </label>

          <label className="settings-toggle">
            <input
              type="checkbox"
              checked={settings.newArtwork}
              onChange={(e) => handleChange('newArtwork', e.target.checked)}
              disabled={!settings.enabled}
            />
            <span>יצירה חדשה נוספה</span>
          </label>

          <label className="settings-toggle">
            <input
              type="checkbox"
              checked={settings.upcomingTask}
              onChange={(e) => handleChange('upcomingTask', e.target.checked)}
              disabled={!settings.enabled}
            />
            <span>משימה קרובה (תאריך יעד)</span>
          </label>

          <label className="settings-toggle">
            <input
              type="checkbox"
              checked={settings.clientLinked}
              onChange={(e) => handleChange('clientLinked', e.target.checked)}
              disabled={!settings.enabled}
            />
            <span>שיוך יצירה ללקוח</span>
          </label>

          <div className="settings-row">
            <label>מיקום ההתראות</label>
            <select
              className="form-select"
              value={settings.position}
              onChange={(e) => handleChange('position', e.target.value)}
              disabled={!settings.enabled}
            >
              <option value="top-left">פינה עליונה שמאל</option>
              <option value="top-right">פינה עליונה ימין</option>
              <option value="top-center">מרכז עליון</option>
              <option value="bottom-left">פינה תחתונה שמאל</option>
              <option value="bottom-right">פינה תחתונה ימין</option>
              <option value="bottom-center">מרכז תחתון</option>
            </select>
          </div>
        </div>
      </div>

      <div className="settings-section card">
        <h3>📦 ניהול גרסאות ליצירה</h3>
        <p className="settings-desc">
          שמירת Snapshot אוטומטית לפני כל שינוי ביצירה. מאפשר השוואת גרסאות (מחיר קודם/חדש, תיאור קודם/חדש) וכפתור "שחזר לגרסה זו".
        </p>
        <label className="settings-toggle">
          <input
            type="checkbox"
            checked={settings.artworkVersioning !== false}
            onChange={(e) => handleChange('artworkVersioning', e.target.checked)}
          />
          <span>הפעל שמירת גרסאות אוטומטית</span>
        </label>
      </div>

      <div className="settings-section card">
        <h3>📡 התראות בזמן אמת (Socket.io)</h3>
        <p className="settings-desc">התראות מיידיות כשמתבצעות פעולות במערכת (מטאב אחר או ממכשיר אחר)</p>
        <label className="settings-toggle">
          <input
            type="checkbox"
            checked={settings.realTime}
            onChange={(e) => handleChange('realTime', e.target.checked)}
            disabled={!settings.enabled}
          />
          <span>הפעל התראות בזמן אמת</span>
        </label>
      </div>

      {saved && (
        <div className="settings-saved-toast">✓ ההגדרות נשמרו אוטומטית</div>
      )}
    </div>
  );
}

export default Settings;
