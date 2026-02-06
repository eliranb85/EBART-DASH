import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNotifications } from '../contexts/NotificationContext';
import VersionHistoryModal from './VersionHistoryModal';

function ArtworkRow({ artwork, onDelete, onUpdate, onSuccess, onRestored }) {
  const { settings } = useNotifications();
  // Debug - בדיקה שהפונקציה מקבלת את onSuccess
  useEffect(() => {
    console.log('🎨 ArtworkRow render - onSuccess:', typeof onSuccess, onSuccess ? 'קיים' : 'לא קיים');
  }, [onSuccess]);
  const [price, setPrice] = useState(artwork.price || '');
  const [priceIls, setPriceIls] = useState(artwork.priceIls || '');
  const [saleStatus, setSaleStatus] = useState(artwork.saleStatus || 'זמין למכירה');
  const [notes, setNotes] = useState(artwork.notes || '');
  const [height, setHeight] = useState(artwork.height || '');
  const [width, setWidth] = useState(artwork.width || '');
  const [year, setYear] = useState(artwork.year || '');
  const [unit, setUnit] = useState(artwork.unit || 'cm');
  const [currency, setCurrency] = useState(artwork.currency || 'USD');
  const [inventory, setInventory] = useState(artwork.inventory || '');
  const [location, setLocation] = useState(artwork.location || '');
  const [artistName, setArtistName] = useState(artwork.artistName || '');
  const [medium, setMedium] = useState(artwork.medium || '');
  const [description, setDescription] = useState(artwork.description || '');
  const [quote, setQuote] = useState(artwork.quote || '');
  const [cta, setCta] = useState(artwork.cta || '');
  const [cta2, setCta2] = useState(artwork.cta2 || '');
  const [order, setOrder] = useState(artwork.order || '');
  const [syncStatus, setSyncStatus] = useState('');
  const [showAudit, setShowAudit] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [localSuccessMessage, setLocalSuccessMessage] = useState(null);
  const [isSyncingToWP, setIsSyncingToWP] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);

  // עדכון ה-state כשה-artwork prop משתנה
  useEffect(() => {
    // הדפסה לדיבוג - רק ליצירה הראשונה
    if (artwork._id && artwork.title && artwork.title.includes('Alice')) {
      console.log('🔍 Artwork data for:', artwork.title);
      console.log('  - price:', artwork.price);
      console.log('  - priceIls:', artwork.priceIls);
      console.log('  - artistName:', artwork.artistName);
      console.log('  - medium:', artwork.medium);
      console.log('  - description:', artwork.description ? artwork.description.substring(0, 50) + '...' : 'empty');
      console.log('  - quote:', artwork.quote ? artwork.quote.substring(0, 50) + '...' : 'empty');
      console.log('  - order:', artwork.order);
      console.log('  - All keys:', Object.keys(artwork));
    }
    
    setPrice(artwork.price || artwork.price === 0 ? artwork.price : '');
    setPriceIls(artwork.priceIls || artwork.priceIls === 0 ? artwork.priceIls : '');
    setSaleStatus(artwork.saleStatus || 'זמין למכירה');
    setNotes(artwork.notes || '');
    setHeight(artwork.height || '');
    setWidth(artwork.width || '');
    setYear(artwork.year || '');
    setUnit(artwork.unit || 'cm');
    setCurrency(artwork.currency || 'USD');
    setInventory(artwork.inventory || '');
    setLocation(artwork.location || '');
    setArtistName(artwork.artistName || '');
    setMedium(artwork.medium || '');
    setDescription(artwork.description || '');
    setQuote(artwork.quote || '');
    setCta(artwork.cta || '');
    setCta2(artwork.cta2 || '');
    setOrder(artwork.order || artwork.order === 0 ? artwork.order : '');
  }, [artwork]);

  const handleSave = async () => {
    console.log('💾 handleSave נקרא!');
    try {
      setSyncStatus('שומר...');
      const updatedData = {
        price,
        priceIls,
        saleStatus,
        notes,
        height,
        width,
        year,
        unit,
        currency,
        inventory,
        location,
        artistName,
        medium,
        description,
        quote,
        cta,
        cta2,
        order,
        versioningEnabled: settings.artworkVersioning !== false
      };
      
      console.log('📤 מעדכן MongoDB עם:', updatedData);
      
      // עדכון ב-MongoDB
      const updateSuccess = await onUpdate(artwork._id, updatedData);
      console.log('📥 תגובת MongoDB:', updateSuccess);
      
      if (!updateSuccess) {
        throw new Error('שגיאה בעדכון MongoDB');
      }
      
      console.log('✅ MongoDB עודכן בהצלחה');
      
      // המתן קצת כדי לוודא שהנתונים נשמרו
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // עדכון בוורדפרס
      try {
        console.log('🔄 מתחיל עדכון בוורדפרס...');
        const wpResult = await handleSyncToWP();
        console.log('✅ וורדפרס עודכן בהצלחה, תוצאה:', wpResult);
        setSyncStatus('✅ עודכן בהצלחה ב-MongoDB ווורדפרס');
        
        console.log('📞 בודק אם onSuccess קיים:', typeof onSuccess, onSuccess);
        console.log('📞 onSuccess הוא:', onSuccess);
        
        // הצגת הודעה מקומית
        const successMsg = 'העדכון הצליח! היצירה עודכנה ב-MongoDB ווורדפרס';
        setLocalSuccessMessage(successMsg);
        setTimeout(() => setLocalSuccessMessage(null), 5000);
        
        // קריאה ל-onSuccess
        if (onSuccess && typeof onSuccess === 'function') {
          console.log('📢 קורא ל-onSuccess עם ההודעה');
          try {
            onSuccess(successMsg);
            console.log('✅ onSuccess נקרא בהצלחה');
          } catch (successError) {
            console.error('❌ שגיאה בקריאה ל-onSuccess:', successError);
          }
        } else {
          console.warn('⚠️ onSuccess לא מוגדר או לא פונקציה!', onSuccess);
        }
        setTimeout(() => {
          setSyncStatus('');
        }, 5000);
      } catch (wpError) {
        console.error('❌ שגיאה בעדכון וורדפרס:', wpError);
        setSyncStatus('⚠️ עודכן ב-MongoDB אך נכשל בעדכון וורדפרס');
        setTimeout(() => setSyncStatus(''), 5000);
      }
    } catch (err) {
      console.error('❌ שגיאה בשמירה:', err);
      setSyncStatus('❌ שגיאה בשמירה: ' + err.message);
      setTimeout(() => setSyncStatus(''), 5000);
    }
  };

  const handleSyncToWP = async () => {
    setIsSyncingToWP(true);
    setSyncStatus('מעדכן בוורדפרס...');
    setShowSuccessPopup(false);
    
    console.log('🔄 handleSyncToWP נקרא');
    try {
      const payload = {
        title: artwork.title,
        excerpt: artwork.excerpt,
        status: artwork.status || 'publish',
        price,
        priceIls,
        saleStatus,
        height,
        width,
        year,
        unit,
        currency,
        inventory,
        location,
        artistName,
        medium,
        description,
        quote,
        cta,
        cta2,
        order
      };
      console.log('📤 שולח לוורדפרס:', payload);
      
      const response = await axios.post(`http://localhost:5000/api/artworks/${artwork._id}/sync-to-wp`, payload);
      console.log('📥 תגובת וורדפרס:', response.data);
      
      if (response.data && response.data.success) {
        console.log('✅ וורדפרס עודכן בהצלחה');
        setIsSyncingToWP(false);
        setSyncStatus('✅ עודכן בהצלחה!');
        setShowSuccessPopup(true);
        
        // הסתרת הפופ-אפ אחרי 3 שניות
        setTimeout(() => {
          setShowSuccessPopup(false);
          setSyncStatus('');
        }, 3000);
        
        return true;
      } else {
        throw new Error(response.data?.error || 'Unknown error from server');
      }
      console.warn('⚠️ תגובת וורדפרס לא הצליחה:', response.data);
      setIsSyncingToWP(false);
      setSyncStatus('❌ שגיאה בעדכון');
      setTimeout(() => setSyncStatus(''), 3000);
      return false;
    } catch (err) {
      console.error('❌ שגיאה בסנכרון לוורדפרס:', err.message);
      console.error('📋 Error details:', {
        message: err.message,
        status: err.response?.status,
        data: err.response?.data,
        config: err.config
      });
      
      setIsSyncingToWP(false);
      setSyncStatus('❌ שגיאה בעדכון');
      
      // הודעת שגיאה מפורטת יותר
      let errorMessage = 'שגיאה בעדכון בוורדפרס';
      if (err.response) {
        if (err.response.status === 401 || err.response.status === 403) {
          errorMessage = 'שגיאת אימות: הטוקן פג תוקף או לא תקף. אנא בדוק את הגדרות האימות.';
        } else if (err.response.status === 404) {
          errorMessage = 'היצירה לא נמצאה בוורדפרס.';
        } else if (err.response.status === 400) {
          errorMessage = err.response.data?.error || 'שגיאה בנתונים שנשלחו.';
        } else {
          errorMessage = err.response.data?.error || err.response.data?.details || `שגיאת שרת (${err.response.status})`;
        }
      } else if (err.request) {
        errorMessage = 'לא התקבלה תגובה מהשרת. אנא בדוק שהשרת פועל.';
      } else {
        errorMessage = err.message || 'שגיאה לא ידועה';
      }
      
      alert(errorMessage);
      setTimeout(() => setSyncStatus(''), 3000);
      return false;
    }
  };

  return (
    <>
      <tr>
        <td style={{ width: '80px', padding: '0.5rem' }}>
          {artwork.imageUrl ? (
            <img 
              src={artwork.imageUrl} 
              alt={artwork.altText || artwork.title} 
              style={{ width: '70px', height: '70px', objectFit: 'cover' }}
            />
          ) : '—'}
        </td>
        <td style={{ maxWidth: '150px' }}>
          <strong style={{ fontSize: '0.9rem', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{artwork.title}</strong>
          {artwork.excerpt && (
            <div style={{ fontSize: '0.75em', color: '#666', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {artwork.excerpt.substring(0, 40)}...
            </div>
          )}
        </td>
        <td style={{ fontSize: '0.85rem' }}>{artwork.status}</td>
        <td style={{ fontSize: '0.85rem' }}>
          <div style={{ marginBottom: '3px' }}>
            <label style={{ fontSize: '0.7em', display: 'block' }}>מחיר ({currency}):</label>
            <input type="number" value={price} onChange={e => setPrice(Number(e.target.value))} style={{ width: '100%', padding: '0.3rem', fontSize: '0.8rem' }} />
          </div>
          <div>
            <label style={{ fontSize: '0.7em', display: 'block' }}>מחיר (₪):</label>
            <input type="number" value={priceIls} onChange={e => setPriceIls(Number(e.target.value))} style={{ width: '100%', padding: '0.3rem', fontSize: '0.8rem' }} />
          </div>
        </td>
        <td>
          <select value={saleStatus} onChange={e => setSaleStatus(e.target.value)} style={{ width: '100%', padding: '0.4rem', fontSize: '0.8rem' }}>
            <option value="זמין למכירה">זמין למכירה</option>
            <option value="נמכר">נמכר</option>
          </select>
        </td>
        <td style={{ fontSize: '0.8rem', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {(artwork.categories || []).map(c => typeof c === 'object' ? c.name : c).join(', ')}
        </td>
        <td style={{ fontSize: '0.85rem' }}>
          <div style={{ display: 'flex', gap: '2px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="text" value={height} onChange={e => setHeight(e.target.value)} style={{ width: '35px', padding: '0.3rem', fontSize: '0.8rem' }} />
            <span>×</span>
            <input type="text" value={width} onChange={e => setWidth(e.target.value)} style={{ width: '35px', padding: '0.3rem', fontSize: '0.8rem' }} />
            <select value={unit} onChange={e => setUnit(e.target.value)} style={{ width: '50px', padding: '0.3rem', fontSize: '0.75rem' }}>
              <option value="cm">cm</option>
              <option value="in">in</option>
              <option value="mm">mm</option>
            </select>
          </div>
        </td>
        <td>
          <input type="text" value={year} onChange={e => setYear(e.target.value)} style={{ width: '100%', padding: '0.4rem', fontSize: '0.8rem' }} />
        </td>
        <td>
          <select value={currency} onChange={e => setCurrency(e.target.value)} style={{ width: '100%', padding: '0.4rem', fontSize: '0.8rem' }}>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
            <option value="JPY">JPY</option>
            <option value="ILS">ILS</option>
          </select>
        </td>
        <td>
          <div style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
            <input type="text" value={inventory} onChange={e => setInventory(e.target.value)} style={{ width: '70px', padding: '0.4rem', fontSize: '0.8rem' }} />
            <button
              type="button"
              onClick={() => setInventory(Math.floor(100000 + Math.random() * 900000).toString())}
              title="הגר מספר"
              style={{ padding: '0.3rem', fontSize: '0.75rem', cursor: 'pointer', border: 'none', background: '#F5E6D3', borderRadius: '4px' }}
            >
              🎲
            </button>
          </div>
        </td>
        <td>
          <input type="text" value={location} onChange={e => setLocation(e.target.value)} style={{ width: '100%', padding: '0.4rem', fontSize: '0.8rem' }} />
        </td>
        <td>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} style={{ width: '100%', padding: '0.4rem', fontSize: '0.8rem', resize: 'vertical' }} />
        </td>
        <td>
          <div className="action-buttons">
            <button className="btn btn-success" onClick={handleSave}>💾 שמור</button>
            <button className="btn btn-secondary" onClick={() => setIsExpanded(!isExpanded)}>
              {isExpanded ? '▼ צמצם' : '▶ הרחב'}
            </button>
            <button className="btn btn-danger" onClick={() => onDelete(artwork._id)}>🗑️ מחק</button>
            <button 
              className="btn btn-primary" 
              onClick={handleSyncToWP}
              disabled={isSyncingToWP}
              style={{ 
                position: 'relative',
                opacity: isSyncingToWP ? 0.7 : 1,
                cursor: isSyncingToWP ? 'not-allowed' : 'pointer'
              }}
            >
              {isSyncingToWP ? (
                <>
                  <span className="spinner" style={{ marginLeft: '0.5rem' }}></span>
                  מעדכן...
                </>
              ) : (
                '🔄 עדכן בוורדפרס'
              )}
            </button>
            <button className="btn btn-secondary" onClick={() => setShowAudit(true)}>🕓 היסטוריה</button>
            {syncStatus && (
              <div style={{ 
                fontSize: '0.8rem', 
                color: syncStatus.includes('✅') ? '#FF8C69' : syncStatus.includes('⚠️') ? '#f59e0b' : '#ef4444', 
                marginTop: '4px', 
                textAlign: 'center',
                fontWeight: '500'
              }}>
                {syncStatus}
              </div>
            )}
            {/* פופ-אפ הצלחה */}
            {showSuccessPopup && (
              <div 
                style={{
                  position: 'fixed',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  background: 'white',
                  padding: '2rem',
                  borderRadius: '12px',
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)',
                  zIndex: 100000,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '1rem',
                  minWidth: '300px',
                  animation: 'popIn 0.3s ease',
                  border: '3px solid #FF8C69'
                }}
              >
                <div style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  background: '#FF8C69',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2rem',
                  animation: 'scaleIn 0.3s ease'
                }}>
                  ✅
                </div>
                <h3 style={{ 
                  margin: 0, 
                  color: '#333', 
                  fontSize: '1.3rem',
                  fontWeight: '600'
                }}>
                  העדכון הצליח!
                </h3>
                <p style={{ 
                  margin: 0, 
                  color: '#666', 
                  fontSize: '0.95rem',
                  textAlign: 'center'
                }}>
                  היצירה עודכנה בהצלחה בוורדפרס
                </p>
              </div>
            )}
            
            {/* Overlay כהה מאחורי הפופ-אפ */}
            {showSuccessPopup && (
              <div 
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'rgba(0, 0, 0, 0.5)',
                  zIndex: 99999,
                  animation: 'fadeIn 0.3s ease'
                }}
                onClick={() => setShowSuccessPopup(false)}
              />
            )}
            
            {localSuccessMessage && (
              <div style={{
                position: 'fixed',
                top: '20px',
                right: '20px',
                background: '#FF8C69',
                color: 'white',
                padding: '1rem 1.5rem',
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                zIndex: 99999,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.95rem',
                fontWeight: '500',
                maxWidth: '400px',
                minWidth: '300px',
                border: '2px solid #FF7A50'
              }}>
                <span style={{ fontSize: '1.5rem' }}>✅</span>
                <span>{localSuccessMessage}</span>
              </div>
            )}
          </div>
        </td>
      </tr>
      {isExpanded && (
        <tr className="expanded-row">
          <td colSpan="13">
            <div className="expanded-content">
              <div className="form-group">
                <label className="form-label"><strong>שם אמן:</strong></label>
                <input className="form-input" type="text" value={artistName} onChange={e => setArtistName(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label"><strong>חומר/טכניקה:</strong></label>
                <input className="form-input" type="text" value={medium} onChange={e => setMedium(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label"><strong>סדר מיון:</strong></label>
                <input className="form-input" type="number" value={order} onChange={e => setOrder(Number(e.target.value))} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label"><strong>תיאור:</strong></label>
                <textarea className="form-textarea" value={description} onChange={e => setDescription(e.target.value)} rows={4} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label"><strong>ציטוט:</strong></label>
                <textarea className="form-textarea" value={quote} onChange={e => setQuote(e.target.value)} rows={3} />
              </div>
              <div className="form-group">
                <label className="form-label"><strong>CTA:</strong></label>
                <input className="form-input" type="text" value={cta} onChange={e => setCta(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label"><strong>CTA 2:</strong></label>
                <input className="form-input" type="text" value={cta2} onChange={e => setCta2(e.target.value)} />
              </div>
              {artwork.artistNameHe && (
                <div className="form-group">
                  <label className="form-label"><strong>שם אמן (עברית):</strong></label>
                  <input className="form-input" type="text" value={artwork.artistNameHe} readOnly style={{ background: '#f0f0f0', cursor: 'not-allowed' }} />
                </div>
              )}
              {artwork.priceIls && (
                <div className="form-group">
                  <label className="form-label"><strong>מחיר בשקלים:</strong></label>
                  <input className="form-input" type="number" value={artwork.priceIls} readOnly style={{ background: '#f0f0f0', cursor: 'not-allowed' }} />
                </div>
              )}
              {artwork.descriptionHe && (
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label"><strong>תיאור (עברית):</strong></label>
                  <textarea className="form-textarea" value={artwork.descriptionHe} readOnly rows={3} style={{ background: '#f0f0f0', cursor: 'not-allowed' }} />
                </div>
              )}
              {artwork.locationHe && (
                <div className="form-group">
                  <label className="form-label"><strong>מיקום (עברית):</strong></label>
                  <input className="form-input" type="text" value={artwork.locationHe} readOnly style={{ background: '#f0f0f0', cursor: 'not-allowed' }} />
                </div>
              )}
              {artwork.rankMathTitle && (
                <div className="form-group">
                  <label className="form-label"><strong>SEO Title:</strong></label>
                  <input className="form-input" type="text" value={artwork.rankMathTitle} readOnly style={{ background: '#f0f0f0', cursor: 'not-allowed' }} />
                </div>
              )}
              {artwork.rankMathFocusKeyword && (
                <div className="form-group">
                  <label className="form-label"><strong>Focus Keyword:</strong></label>
                  <input className="form-input" type="text" value={artwork.rankMathFocusKeyword} readOnly style={{ background: '#f0f0f0', cursor: 'not-allowed' }} />
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
      {showAudit && (
        <VersionHistoryModal
          artworkId={artwork._id}
          currentArtwork={artwork}
          onClose={() => setShowAudit(false)}
          onRestored={(restored) => onRestored && onRestored(restored)}
        />
      )}
    </>
  );
}

export default ArtworkRow;
