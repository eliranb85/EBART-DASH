import React, { useState, useEffect } from 'react';
import './InstagramFeed.css';

const InstagramFeed = () => {
  const [instagramUsername, setInstagramUsername] = useState(() => {
    // טעינת שם המשתמש מ-localStorage
    return localStorage.getItem('instagramUsername') || '';
  });
  const [currentUsername, setCurrentUsername] = useState(instagramUsername);
  const [posts, setPosts] = useState(() => {
    // טעינת פוסטים מ-localStorage
    const savedPosts = localStorage.getItem('instagramPosts');
    return savedPosts ? JSON.parse(savedPosts) : [];
  });
  const [newPostUrl, setNewPostUrl] = useState('');

  // טעינת סקריפט Instagram Embed
  useEffect(() => {
    const script = document.createElement('script');
    script.src = '//www.instagram.com/embed.js';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    return () => {
      // ניקוי בעת unmount
      const existingScript = document.querySelector('script[src="//www.instagram.com/embed.js"]');
      if (existingScript) {
        document.body.removeChild(existingScript);
      }
    };
  }, []);

  // רענון embed כאשר מוסיפים פוסטים
  useEffect(() => {
    if (window.instgrm) {
      window.instgrm.Embeds.process();
    }
  }, [posts]);

  const handleSaveUsername = () => {
    if (currentUsername.trim()) {
      const username = currentUsername.trim().replace('@', ''); // הסרת @ אם יש
      setInstagramUsername(username);
      localStorage.setItem('instagramUsername', username);
    }
  };

  const handleUsernameChange = (e) => {
    setCurrentUsername(e.target.value);
  };

  // חילוץ POST_ID מקישור אינסטגרם
  const extractPostId = (url) => {
    const match = url.match(/instagram\.com\/p\/([A-Za-z0-9_-]+)/);
    return match ? match[1] : null;
  };

  // הוספת פוסט חדש
  const handleAddPost = () => {
    if (newPostUrl.trim()) {
      const postId = extractPostId(newPostUrl.trim());
      if (postId) {
        const newPost = {
          id: Date.now(),
          postId: postId,
          url: newPostUrl.trim(),
          addedAt: new Date().toISOString()
        };
        const updatedPosts = [...posts, newPost];
        setPosts(updatedPosts);
        localStorage.setItem('instagramPosts', JSON.stringify(updatedPosts));
        setNewPostUrl('');
        
        // רענון embed
        setTimeout(() => {
          if (window.instgrm) {
            window.instgrm.Embeds.process();
          }
        }, 100);
      } else {
        alert('קישור לא תקין. אנא הזן קישור לפוסט אינסטגרם (לדוגמה: https://www.instagram.com/p/ABC123/)');
      }
    }
  };

  // מחיקת פוסט
  const handleDeletePost = (postId) => {
    if (window.confirm('האם אתה בטוח שברצונך למחוק את הפוסט?')) {
      const updatedPosts = posts.filter(p => p.id !== postId);
      setPosts(updatedPosts);
      localStorage.setItem('instagramPosts', JSON.stringify(updatedPosts));
    }
  };

  // URL של אינסטגרם - אם יש שם משתמש, נשתמש בו
  const instagramUrl = instagramUsername 
    ? `https://www.instagram.com/${instagramUsername}/embed/`
    : 'https://www.instagram.com/';

  return (
    <div className="instagram-feed-container">
      <div className="card">
        <h2 className="card-title">📷 אינסטגרם Feed</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          כאן תוכל לראות את הפיד של האינסטגרם שלך
        </p>

        {/* הגדרת שם משתמש */}
        <div className="instagram-settings">
          <h3 style={{ marginBottom: '1rem' }}>⚙️ הגדרות</h3>
          <div className="username-input-group">
            <label htmlFor="instagram-username">שם משתמש באינסטגרם:</label>
            <div className="input-with-button">
              <input
                id="instagram-username"
                type="text"
                className="form-input"
                placeholder="לדוגמה: your_username"
                value={currentUsername}
                onChange={handleUsernameChange}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleSaveUsername();
                  }
                }}
              />
              <button className="btn btn-primary" onClick={handleSaveUsername}>
                💾 שמור
              </button>
            </div>
            <small style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', display: 'block' }}>
              הזן את שם המשתמש שלך באינסטגרם (ללא @)
            </small>
          </div>
        </div>
      </div>

      {/* אםrame של אינסטגרם */}
      {instagramUsername ? (
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>📷 פיד אינסטגרם: @{instagramUsername}</h3>
          
          {/* הערה: אינסטגרם חוסם iframe בגלל X-Frame-Options */}
          <div className="instagram-warning">
            <p>
              ⚠️ <strong>הערה:</strong> אינסטגרם חוסם הצגת פרופילים ב-iframe מסיבות אבטחה.
              <br />
              לחלופין, תוכל להשתמש ב-<a href={`https://www.instagram.com/${instagramUsername}/`} target="_blank" rel="noopener noreferrer">קישור ישיר לפרופיל</a> או להשתמש ב-Instagram Embed API.
            </p>
          </div>

          {/* ניסיון להציג iframe */}
          <div className="instagram-iframe-container">
            <iframe
              src={instagramUrl}
              className="instagram-iframe"
              title={`Instagram feed of ${instagramUsername}`}
              frameBorder="0"
              scrolling="no"
              allowTransparency="true"
              allow="encrypted-media"
            />
          </div>

          {/* חלופה: קישור ישיר */}
          <div className="instagram-link-alternative">
            <a 
              href={`https://www.instagram.com/${instagramUsername}/`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              🔗 פתח פרופיל אינסטגרם בחלון חדש
            </a>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="instagram-placeholder">
            <p>👆 אנא הזן את שם המשתמש שלך באינסטגרם למעלה כדי להציג את הפיד</p>
          </div>
        </div>
      )}

      {/* הוספת פוסטים חדשים */}
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>➕ הוספת פוסט חדש</h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
          הזן קישור לפוסט אינסטגרם כדי להוסיף אותו לפיד:
        </p>
        <div className="add-post-form">
          <div className="input-with-button">
            <input
              type="text"
              className="form-input"
              placeholder="לדוגמה: https://www.instagram.com/p/ABC123/"
              value={newPostUrl}
              onChange={(e) => setNewPostUrl(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleAddPost();
                }
              }}
            />
            <button className="btn btn-primary" onClick={handleAddPost}>
              ➕ הוסף פוסט
            </button>
          </div>
          <small style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', display: 'block' }}>
            העתק את הקישור לפוסט מהאינסטגרם והדבק כאן
          </small>
        </div>
      </div>

      {/* הצגת פוסטים */}
      {posts.length > 0 ? (
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>📷 פוסטים ({posts.length})</h3>
          <div className="instagram-posts-container">
            {posts.map((post) => (
              <div key={post.id} className="instagram-post-wrapper">
                <div className="post-header">
                  <span className="post-id">Post ID: {post.postId}</span>
                  <button
                    className="btn-icon"
                    onClick={() => handleDeletePost(post.id)}
                    title="מחק פוסט"
                  >
                    🗑️
                  </button>
                </div>
                <blockquote
                  className="instagram-media"
                  data-instgrm-permalink={`https://www.instagram.com/p/${post.postId}/`}
                  data-instgrm-version="14"
                >
                  <a href={`https://www.instagram.com/p/${post.postId}/`}>
                    View this post on Instagram
                  </a>
                </blockquote>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="instagram-placeholder">
            <p>👆 הוסף פוסטים באמצעות הטופס למעלה כדי להציג אותם כאן</p>
            <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              העתק קישור לפוסט מהאינסטגרם (לדוגמה: https://www.instagram.com/p/ABC123/) והדבק בטופס
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstagramFeed;

