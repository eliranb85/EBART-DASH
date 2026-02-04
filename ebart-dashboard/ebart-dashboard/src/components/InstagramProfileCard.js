import React, { useState, useEffect } from 'react';
import './InstagramProfileCard.css';

const STORAGE_KEY = 'instagramProfileData';
const DEFAULT_PROFILE = {
  username: 'eb_art_artist',
  displayName: 'eliran bar on',
  followers: 3323,
  posts: 589
};

const loadProfile = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        username: parsed.username ?? DEFAULT_PROFILE.username,
        displayName: parsed.displayName ?? DEFAULT_PROFILE.displayName,
        followers: Number(parsed.followers) || DEFAULT_PROFILE.followers,
        posts: Number(parsed.posts) || DEFAULT_PROFILE.posts
      };
    }
  } catch (_) {}
  return { ...DEFAULT_PROFILE };
};

const saveProfile = (data) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

const formatNumber = (n) => {
  if (n >= 1000) {
    return n.toLocaleString('he-IL');
  }
  return String(n);
};

const InstagramProfileCard = () => {
  const [profile, setProfile] = useState(loadProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(profile);

  useEffect(() => {
    setProfile(loadProfile());
  }, []);

  useEffect(() => {
    setEditForm(profile);
  }, [profile]);

  const handleSave = () => {
    const next = {
      username: (editForm.username || '').trim() || profile.username,
      displayName: (editForm.displayName || '').trim() || profile.displayName,
      followers: Math.max(0, parseInt(editForm.followers, 10) || 0),
      posts: Math.max(0, parseInt(editForm.posts, 10) || 0)
    };
    setProfile(next);
    saveProfile(next);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditForm(profile);
    setIsEditing(false);
  };

  const instagramUrl = `https://www.instagram.com/${profile.username}/`;

  return (
    <div className="instagram-profile-card home-profile-block">
      <div className="instagram-profile-card__inner">
        <div className="instagram-profile-card__header">
          <h2 className="instagram-profile-card__title">📷 פרופיל אינסטגרם</h2>
          {!isEditing ? (
            <button
              type="button"
              className="instagram-profile-card__edit-btn"
              onClick={() => setIsEditing(true)}
              aria-label="ערוך נתוני פרופיל"
            >
              ✏️ ערוך
            </button>
          ) : (
            <div className="instagram-profile-card__edit-actions">
              <button type="button" className="btn btn-primary" onClick={handleSave}>
                💾 שמור
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleCancel}>
                ביטול
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="instagram-profile-card__form">
            <div className="form-group">
              <label className="form-label">שם משתמש</label>
              <input
                type="text"
                className="form-input"
                value={editForm.username}
                onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                placeholder="eb_art_artist"
                dir="ltr"
              />
            </div>
            <div className="form-group">
              <label className="form-label">שם תצוגה</label>
              <input
                type="text"
                className="form-input"
                value={editForm.displayName}
                onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                placeholder="eliran bar on"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">עוקבים</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  value={editForm.followers}
                  onChange={(e) => setEditForm({ ...editForm, followers: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">פוסטים</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  value={editForm.posts}
                  onChange={(e) => setEditForm({ ...editForm, posts: e.target.value })}
                />
              </div>
            </div>
          </div>
        ) : (
          <>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="instagram-profile-card__link-block"
            >
              <div className="instagram-profile-card__username" dir="ltr">
                {profile.username}
              </div>
              <div className="instagram-profile-card__display-name">
                {profile.displayName}
              </div>
            </a>
            <div className="instagram-profile-card__stats">
              <span className="instagram-profile-card__stat">
                <span className="instagram-profile-card__stat-value">
                  {formatNumber(profile.followers)}
                </span>
                <span className="instagram-profile-card__stat-label">עוקבים</span>
              </span>
              <span className="instagram-profile-card__stat-sep">•</span>
              <span className="instagram-profile-card__stat">
                <span className="instagram-profile-card__stat-value">
                  {formatNumber(profile.posts)}
                </span>
                <span className="instagram-profile-card__stat-label">פוסטים</span>
              </span>
            </div>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="instagram-profile-card__open-link"
            >
              🔗 פתח פרופיל באינסטגרם
            </a>
          </>
        )}
      </div>
    </div>
  );
};

export default InstagramProfileCard;
