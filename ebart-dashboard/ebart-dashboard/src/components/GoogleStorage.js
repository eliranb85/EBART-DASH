import React, { useState, useEffect } from 'react';
import { getFiles, uploadFile, deleteFile, deleteFolder, createFolder, getFileUrl, copyToClipboard, testConnection } from '../services/googleStorageService';
import { backupArtworks, getBackups } from '../services/api';
import './GoogleStorage.css';

const GoogleStorage = () => {
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [currentPrefix, setCurrentPrefix] = useState('');
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('artwork');
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [backupLoading, setBackupLoading] = useState(false);
  const [backups, setBackups] = useState([]);

  useEffect(() => {
    checkConnection();
    loadFiles(currentPrefix);
  }, [currentPrefix]);

  const loadBackups = async () => {
    try {
      const data = await getBackups(10);
      setBackups(data.backups || []);
    } catch (_) {}
  };

  useEffect(() => { loadBackups(); }, []);

  const handleBackup = async () => {
    try {
      setBackupLoading(true);
      setError(null);
      const result = await backupArtworks();
      const msg = result.imagesUploaded != null
        ? `גיבוי הושלם: ${result.count} יצירות, ${result.imagesUploaded} תמונות → backups/artworks/`
        : `גיבוי הושלם: ${result.count} יצירות נשמרו ל-backups/artworks/`;
      setSuccess(msg);
      loadBackups();
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      setError('שגיאה בגיבוי: ' + (err.response?.data?.message || err.message));
    } finally {
      setBackupLoading(false);
    }
  };

  const checkConnection = async () => {
    try {
      const status = await testConnection();
      setConnectionStatus(status);
    } catch (error) {
      setConnectionStatus({ status: 'error', message: 'לא ניתן להתחבר ל-Google Cloud Storage' });
    }
  };

  const loadFiles = async (prefix = '') => {
    try {
      setLoading(true);
      setError(null);
      const data = await getFiles(prefix);
      setFolders(data.folders);
      setFiles(data.files);
      updateBreadcrumbs(prefix);
    } catch (error) {
      setError('שגיאה בטעינת הקבצים: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const updateBreadcrumbs = (prefix) => {
    if (!prefix) {
      setBreadcrumbs([]);
      return;
    }
    
    const parts = prefix.split('/').filter(p => p);
    const crumbs = parts.map((part, index) => ({
      name: part,
      path: parts.slice(0, index + 1).join('/') + '/'
    }));
    setBreadcrumbs(crumbs);
  };

  const navigateToFolder = (folderPath) => {
    setCurrentPrefix(folderPath);
  };

  const navigateUp = () => {
    if (breadcrumbs.length > 0) {
      const newPath = breadcrumbs.length > 1 
        ? breadcrumbs[breadcrumbs.length - 2].path 
        : '';
      setCurrentPrefix(newPath);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      setError('אנא הזן שם לתיקייה');
      return;
    }

    try {
      await createFolder(newFolderName, currentPrefix);
      setSuccess(`התיקייה "${newFolderName}" נוצרה בהצלחה! 📁`);
      setShowNewFolderModal(false);
      setNewFolderName('');
      await loadFiles(currentPrefix);
    } catch (error) {
      setError('שגיאה ביצירת התיקייה: ' + error.message);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    
    if (!selectedFile) {
      setError('אנא בחר קובץ להעלאה');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setSuccess(null);

      await uploadFile(selectedFile, description, category, currentPrefix);
      
      setSuccess(`הקובץ ${selectedFile.name} הועלה בהצלחה! ✅`);
      
      await loadFiles(currentPrefix);
      
      setSelectedFile(null);
      setDescription('');
      setCategory('artwork');
      setPreviewImage(null);
      
      const fileInput = document.getElementById('file-input');
      if (fileInput) fileInput.value = '';
      
    } catch (error) {
      setError('שגיאה בהעלאת הקובץ: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFile = async (filename) => {
    if (!window.confirm(`האם אתה בטוח שברצונך למחוק את ${filename}?`)) {
      return;
    }

    try {
      setError(null);
      await deleteFile(filename);
      setSuccess(`הקובץ נמחק בהצלחה! ✅`);
      await loadFiles(currentPrefix);
    } catch (error) {
      setError('שגיאה במחיקת הקובץ: ' + error.message);
    }
  };

  const handleDeleteFolder = async (folderPath, folderName) => {
    if (!window.confirm(`האם אתה בטוח שברצונך למחוק את התיקייה "${folderName}" ואת כל התוכן שלה?`)) {
      return;
    }

    try {
      setError(null);
      const result = await deleteFolder(folderPath);
      setSuccess(`התיקייה "${folderName}" נמחקה בהצלחה! (${result.deletedFiles} קבצים) ✅`);
      await loadFiles(currentPrefix);
    } catch (error) {
      setError('שגיאה במחיקת התיקייה: ' + error.message);
    }
  };

  const handleCopyUrl = async (filename, url) => {
    try {
      const copied = await copyToClipboard(url);
      if (copied) {
        setSuccess(`הקישור הועתק ללוח! 📋`);
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError('לא ניתן להעתיק את הקישור');
      }
    } catch (error) {
      setError('שגיאה בהעתקת הקישור: ' + error.message);
    }
  };

  const handleGenerateNewUrl = async (filename) => {
    try {
      setError(null);
      await getFileUrl(filename, 7);
      setSuccess(`נוצר קישור חדש! תוקף: 7 ימים`);
      await loadFiles(currentPrefix);
    } catch (error) {
      setError('שגיאה ביצירת קישור חדש: ' + error.message);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('he-IL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="google-storage-container">
      <div className="storage-header">
        <h2 className="storage-title">
          <span className="title-icon">☁️</span>
          אחסון יצירות בענן
          <span className="title-subtitle">Google Cloud Storage</span>
        </h2>
        
        {connectionStatus && (
          <div className={`connection-status ${connectionStatus.status}`}>
            {connectionStatus.message}
          </div>
        )}

        <div className="backup-section">
          <button
            className="btn btn-primary"
            onClick={handleBackup}
            disabled={backupLoading || connectionStatus?.status === 'error'}
          >
            {backupLoading ? '⏳ מסנכרן...' : '📦 גיבוי יצירות ל-GCS'}
          </button>
          <span className="backup-hint">גיבוי אוטומטי כל יום בשעה 02:00</span>
        </div>
      </div>

      {backups.length > 0 && (
        <div className="backup-list card">
          <h4>גיבויים אחרונים</h4>
          <ul>
            {backups.slice(0, 5).map((b, i) => (
              <li key={i}>
                {b.filename?.replace('backups/artworks/', '') || b.date} {b.size ? `(${Math.round(b.size / 1024)} KB)` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <span className="alert-icon">❌</span>
          {error}
          <button className="alert-close" onClick={() => setError(null)}>×</button>
        </div>
      )}
      
      {success && (
        <div className="alert alert-success">
          <span className="alert-icon">✅</span>
          {success}
          <button className="alert-close" onClick={() => setSuccess(null)}>×</button>
        </div>
      )}

      {/* ניווט - Breadcrumbs */}
      <div className="breadcrumbs-section card">
        <div className="breadcrumbs">
          <button 
            className="breadcrumb-item root"
            onClick={() => setCurrentPrefix('')}
          >
            🏠 ראשי
          </button>
          {breadcrumbs.map((crumb, index) => (
            <React.Fragment key={index}>
              <span className="breadcrumb-separator">/</span>
              <button 
                className="breadcrumb-item"
                onClick={() => navigateToFolder(crumb.path)}
              >
                📁 {crumb.name}
              </button>
            </React.Fragment>
          ))}
        </div>
        <div className="breadcrumb-actions">
          {currentPrefix && (
            <button className="btn btn-secondary btn-small" onClick={navigateUp}>
              ⬆️ חזור
            </button>
          )}
          <button className="btn btn-primary btn-small" onClick={() => setShowNewFolderModal(true)}>
            📁+ תיקייה חדשה
          </button>
        </div>
      </div>

      {/* טופס העלאה */}
      <div className="upload-section card">
        <h3 className="section-title">
          <span className="section-icon">📤</span>
          העלאת יצירה חדשה
          {currentPrefix && <span className="current-folder-indicator">לתיקייה: {breadcrumbs[breadcrumbs.length - 1]?.name}</span>}
        </h3>
        
        <form onSubmit={handleUpload} className="upload-form">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="file-input">
                <span className="label-icon">🖼️</span>
                בחר קובץ תמונה
              </label>
              <input
                id="file-input"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="file-input"
                disabled={uploading}
              />
              {selectedFile && (
                <div className="selected-file-info">
                  <span className="file-name">📄 {selectedFile.name}</span>
                  <span className="file-size">{formatFileSize(selectedFile.size)}</span>
                </div>
              )}
            </div>

            {previewImage && (
              <div className="preview-container">
                <img src={previewImage} alt="תצוגה מקדימה" className="preview-image" />
              </div>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="description">
                <span className="label-icon">📝</span>
                תיאור (אופציונלי)
              </label>
              <input
                id="description"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="תיאור קצר של היצירה..."
                className="form-input"
                disabled={uploading}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="category">
                <span className="label-icon">📁</span>
                קטגוריה
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="form-select"
                disabled={uploading}
              >
                <option value="artwork">יצירה</option>
                <option value="sculpture">פיסול</option>
                <option value="painting">ציור</option>
                <option value="photography">צילום</option>
                <option value="digital">דיגיטלי</option>
                <option value="other">אחר</option>
              </select>
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-upload"
            disabled={!selectedFile || uploading}
          >
            {uploading ? (
              <>
                <span className="spinner"></span>
                מעלה...
              </>
            ) : (
              <>
                <span className="btn-icon">☁️</span>
                העלה לענן
              </>
            )}
          </button>
        </form>
      </div>

      {/* רשימת תיקיות וקבצים */}
      <div className="files-section card">
        <div className="section-header">
          <h3 className="section-title">
            <span className="section-icon">📂</span>
            תיקיות וקבצים
            <span className="files-count">({folders.length + files.length})</span>
          </h3>
          <button 
            className="btn btn-secondary"
            onClick={() => loadFiles(currentPrefix)}
            disabled={loading}
          >
            🔄 רענן
          </button>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="spinner-large"></div>
            <p>טוען...</p>
          </div>
        ) : folders.length === 0 && files.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📁</div>
            <h3>התיקייה ריקה</h3>
            <p>העלה קבצים או צור תיקיות חדשות</p>
          </div>
        ) : (
          <div className="files-grid">
            {/* תיקיות */}
            {folders.map((folder) => (
              <div key={folder.name} className="file-card folder-card">
                <div className="folder-icon-container">
                  <span className="folder-icon">📁</span>
                </div>
                
                <div className="file-info">
                  <h4 className="file-name" title={folder.displayName}>
                    {folder.displayName}
                  </h4>
                  <div className="file-meta">
                    <span className="meta-item">
                      <span className="meta-icon">📂</span>
                      תיקייה
                    </span>
                  </div>
                </div>

                <div className="file-actions">
                  <button
                    className="btn-action btn-view"
                    onClick={() => navigateToFolder(folder.name)}
                  >
                    👁️ פתח
                  </button>
                  <button
                    className="btn-action btn-delete"
                    onClick={() => handleDeleteFolder(folder.name, folder.displayName)}
                  >
                    🗑️ מחק
                  </button>
                </div>
              </div>
            ))}

            {/* קבצים */}
            {files.map((file) => (
              <div key={file.name} className="file-card">
                {file.contentType?.startsWith('image/') && (
                  <div className="file-image-container">
                    <img 
                      src={file.url} 
                      alt={file.displayName} 
                      className="file-image"
                      onError={(e) => {
                        e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                      }}
                    />
                  </div>
                )}
                
                <div className="file-info">
                  <h4 className="file-name" title={file.displayName}>
                    {file.displayName}
                  </h4>
                  <div className="file-meta">
                    <span className="meta-item">
                      <span className="meta-icon">📏</span>
                      {formatFileSize(file.size)}
                    </span>
                    <span className="meta-item">
                      <span className="meta-icon">📅</span>
                      {formatDate(file.created)}
                    </span>
                  </div>
                </div>

                <div className="file-actions">
                  <button
                    className="btn-action btn-copy"
                    onClick={() => handleCopyUrl(file.displayName, file.url)}
                    title="העתק קישור"
                  >
                    📋 העתק
                  </button>
                  <button
                    className="btn-action btn-refresh"
                    onClick={() => handleGenerateNewUrl(file.name)}
                    title="צור קישור חדש"
                  >
                    🔗 חדש
                  </button>
                  <a
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-action btn-view"
                  >
                    👁️ צפה
                  </a>
                  <button
                    className="btn-action btn-delete"
                    onClick={() => handleDeleteFile(file.name)}
                    title="מחק"
                  >
                    🗑️ מחק
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* מודל יצירת תיקייה */}
      {showNewFolderModal && (
        <div className="modal-overlay" onClick={() => setShowNewFolderModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📁 יצירת תיקייה חדשה</h3>
              <button className="modal-close" onClick={() => setShowNewFolderModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label" htmlFor="folder-name">
                  שם התיקייה
                </label>
                <input
                  id="folder-name"
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="לדוגמה: ציורים, פיסולים, תערוכה-2024..."
                  className="form-input"
                  autoFocus
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleCreateFolder();
                    }
                  }}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowNewFolderModal(false)}>
                ביטול
              </button>
              <button className="btn btn-primary" onClick={handleCreateFolder}>
                📁 צור תיקייה
              </button>
            </div>
          </div>
        </div>
      )}

      {/* מידע נוסף */}
      <div className="info-section card">
        <h3 className="section-title">
          <span className="section-icon">ℹ️</span>
          מידע חשוב
        </h3>
        <ul className="info-list">
          <li>📁 תיקיות עוזרות לך לארגן את היצירות בצורה מסודרת</li>
          <li>📂 ניתן ליצור תיקיות בתוך תיקיות (היררכיה)</li>
          <li>🔗 הקישורים תקפים ל-7 ימים - ניתן לחדש בקליק</li>
          <li>💾 גודל מקסימלי לקובץ: 10MB</li>
          <li>🖼️ פורמטים נתמכים: JPEG, PNG, GIF, WEBP</li>
        </ul>
      </div>
    </div>
  );
};

export default GoogleStorage;
