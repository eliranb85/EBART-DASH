import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNotifications } from '../contexts/NotificationContext';
import VersionHistoryModal from './VersionHistoryModal';

function ArtworkCard({ artwork, onDelete, onUpdate, onSuccess, onRestored }) {
  const { settings } = useNotifications();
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
  const [order, setOrder] = useState(artwork.order || artwork.order === 0 ? artwork.order : '');
  const [syncStatus, setSyncStatus] = useState('');
  const [showAudit, setShowAudit] = useState(false);
  const [isSyncingToWP, setIsSyncingToWP] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);

  useEffect(() => {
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
    try {
      setSyncStatus('שומר...');
      const updatedData = {
        price, priceIls, saleStatus, notes, height, width, year, unit,
        currency, inventory, location, artistName, medium, description, quote, cta, cta2, order,
        versioningEnabled: settings.artworkVersioning !== false
      };
      const updateSuccess = await onUpdate(artwork._id, updatedData);
      if (!updateSuccess) throw new Error('שגיאה בעדכון MongoDB');
      try {
        await handleSyncToWP();
        setSyncStatus('✅ עודכן בהצלחה');
        if (onSuccess && typeof onSuccess === 'function') onSuccess('העדכון הצליח!');
      } catch (wpError) {
        setSyncStatus('⚠️ עודכן ב-MongoDB אך נכשל בעדכון וורדפרס');
      }
      setTimeout(() => setSyncStatus(''), 5000);
    } catch (err) {
      setSyncStatus('❌ שגיאה: ' + err.message);
      setTimeout(() => setSyncStatus(''), 5000);
    }
  };

  const handleSyncToWP = async () => {
    setIsSyncingToWP(true);
    setSyncStatus('מעדכן בוורדפרס...');
    try {
      const payload = {
        title: artwork.title, excerpt: artwork.excerpt, status: artwork.status || 'publish',
        price, priceIls, saleStatus, height, width, year, unit, currency, inventory,
        location, artistName, medium, description, quote, cta, cta2, order
      };
      const response = await axios.post(`http://localhost:5000/api/artworks/${artwork._id}/sync-to-wp`, payload);
      if (response.data?.success) {
        setSyncStatus('✅ עודכן בהצלחה!');
        setShowSuccessPopup(true);
        setTimeout(() => { setShowSuccessPopup(false); setSyncStatus(''); }, 3000);
        return true;
      }
      throw new Error(response.data?.error || 'Unknown error');
    } catch (err) {
      setSyncStatus('❌ שגיאה בעדכון');
      setTimeout(() => setSyncStatus(''), 3000);
      return false;
    } finally {
      setIsSyncingToWP(false);
    }
  };

  const categoriesStr = (artwork.categories || []).map(c => typeof c === 'object' ? c.name : c).join(', ');

  return (
    <div className="artwork-card">
      <div className="artwork-card-header">
        <div className="artwork-card-image">
          {artwork.imageUrl ? (
            <img src={artwork.imageUrl} alt={artwork.altText || artwork.title} />
          ) : (
            <div className="artwork-card-no-image">🖼️</div>
          )}
        </div>
        <div className="artwork-card-title-block">
          <h3 className="artwork-card-title">{artwork.title}</h3>
          {artwork.excerpt && <p className="artwork-card-excerpt">{artwork.excerpt}</p>}
          <span className={`artwork-card-status status-${artwork.status || 'publish'}`}>{artwork.status || 'publish'}</span>
        </div>
      </div>

      <div className="artwork-card-body">
        <div className="artwork-card-section">
          <h4 className="artwork-card-section-title">💰 מחיר ומכירה</h4>
          <div className="artwork-card-grid">
            <div className="artwork-card-field">
              <label>מחיר ({currency})</label>
              <input type="number" value={price} onChange={e => setPrice(Number(e.target.value))} />
            </div>
            <div className="artwork-card-field">
              <label>מחיר (₪)</label>
              <input type="number" value={priceIls} onChange={e => setPriceIls(Number(e.target.value))} />
            </div>
            <div className="artwork-card-field">
              <label>סטטוס מכירה</label>
              <select value={saleStatus} onChange={e => setSaleStatus(e.target.value)}>
                <option value="זמין למכירה">זמין למכירה</option>
                <option value="נמכר">נמכר</option>
              </select>
            </div>
          </div>
        </div>

        <div className="artwork-card-section">
          <h4 className="artwork-card-section-title">📐 מידות ופרטים</h4>
          <div className="artwork-card-grid">
            <div className="artwork-card-field">
              <label>רוחב × גובה</label>
              <div className="artwork-card-dimensions">
                <input type="text" value={width} onChange={e => setWidth(e.target.value)} placeholder="רוחב" />
                <span>×</span>
                <input type="text" value={height} onChange={e => setHeight(e.target.value)} placeholder="גובה" />
                <select value={unit} onChange={e => setUnit(e.target.value)}>
                  <option value="cm">cm</option>
                  <option value="in">in</option>
                  <option value="mm">mm</option>
                </select>
              </div>
            </div>
            <div className="artwork-card-field">
              <label>שנה</label>
              <input type="text" value={year} onChange={e => setYear(e.target.value)} placeholder="2024" />
            </div>
            <div className="artwork-card-field">
              <label>מטבע</label>
              <select value={currency} onChange={e => setCurrency(e.target.value)}>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="ILS">ILS</option>
                <option value="JPY">JPY</option>
              </select>
            </div>
            <div className="artwork-card-field">
              <label>מספר קטלוגי</label>
              <div className="artwork-card-inventory">
                <input type="text" value={inventory} onChange={e => setInventory(e.target.value)} />
                <button type="button" onClick={() => setInventory(Math.floor(100000 + Math.random() * 900000).toString())} title="הגר מספר">🎲</button>
              </div>
            </div>
          </div>
        </div>

        <div className="artwork-card-section">
          <h4 className="artwork-card-section-title">📁 קטגוריות ומיקום</h4>
          <div className="artwork-card-grid">
            <div className="artwork-card-field full-width">
              <label>קטגוריות</label>
              <div className="artwork-card-readonly">{categoriesStr || '—'}</div>
            </div>
            <div className="artwork-card-field">
              <label>מיקום</label>
              <input type="text" value={location} onChange={e => setLocation(e.target.value)} placeholder="מיקום היצירה" />
            </div>
          </div>
        </div>

        <div className="artwork-card-section">
          <h4 className="artwork-card-section-title">✏️ פרטים נוספים</h4>
          <div className="artwork-card-grid artwork-card-grid-extended">
            <div className="artwork-card-field">
              <label>שם אמן</label>
              <input type="text" value={artistName} onChange={e => setArtistName(e.target.value)} />
            </div>
            <div className="artwork-card-field">
              <label>חומר/טכניקה</label>
              <input type="text" value={medium} onChange={e => setMedium(e.target.value)} />
            </div>
            <div className="artwork-card-field">
              <label>סדר מיון</label>
              <input type="number" value={order} onChange={e => setOrder(Number(e.target.value))} />
            </div>
            <div className="artwork-card-field">
              <label>CTA</label>
              <input type="text" value={cta} onChange={e => setCta(e.target.value)} />
            </div>
            <div className="artwork-card-field">
              <label>CTA 2</label>
              <input type="text" value={cta2} onChange={e => setCta2(e.target.value)} />
            </div>
            <div className="artwork-card-field artwork-card-field-full">
              <label>הערות</label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="הערות נוספות" />
            </div>
            <div className="artwork-card-field artwork-card-field-full">
              <label>תיאור</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} placeholder="תיאור היצירה" />
            </div>
            <div className="artwork-card-field artwork-card-field-full">
              <label>ציטוט</label>
              <textarea value={quote} onChange={e => setQuote(e.target.value)} rows={2} placeholder="ציטוט" />
            </div>
          </div>
        </div>
      </div>

      <div className="artwork-card-actions">
        <button className="btn btn-success" onClick={handleSave}>💾 שמור</button>
        <button className="btn btn-primary" onClick={handleSyncToWP} disabled={isSyncingToWP}>
          {isSyncingToWP ? <><span className="spinner"></span>מעדכן...</> : '🔄 עדכן בוורדפרס'}
        </button>
        <button className="btn btn-secondary" onClick={() => setShowAudit(true)}>🕓 היסטוריה</button>
        <button className="btn btn-danger" onClick={() => onDelete(artwork._id)}>🗑️ מחק</button>
        {syncStatus && <span className={`artwork-card-sync-status ${syncStatus.includes('✅') ? 'success' : syncStatus.includes('⚠️') ? 'warning' : 'error'}`}>{syncStatus}</span>}
      </div>

      {showAudit && (
        <VersionHistoryModal
          artworkId={artwork._id}
          currentArtwork={artwork}
          onClose={() => setShowAudit(false)}
          onRestored={(restored) => onRestored && onRestored(restored)}
        />
      )}
      {showSuccessPopup && (
        <>
          <div className="artwork-card-popup-overlay" onClick={() => setShowSuccessPopup(false)} />
          <div className="artwork-card-popup">
            <div className="artwork-card-popup-icon">✅</div>
            <h3>העדכון הצליח!</h3>
            <p>היצירה עודכנה בהצלחה בוורדפרס</p>
          </div>
        </>
      )}
    </div>
  );
}

export default ArtworkCard;
