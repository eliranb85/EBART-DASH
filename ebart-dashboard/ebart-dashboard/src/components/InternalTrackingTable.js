import React, { useState, useEffect, useCallback } from 'react';
import { getArtworks, updateArtworkInternal } from '../services/api';
import './InternalTrackingTable.css';

function InternalInput({ artwork, field, onUpdate, placeholder }) {
  const [value, setValue] = useState(artwork[field] || '');
  useEffect(() => setValue(artwork[field] || ''), [artwork, field]);
  const handleBlur = () => {
    if (value !== (artwork[field] || '')) onUpdate(artwork._id, field, value || null);
  };
  return (
    <input
      type="text"
      className="internal-tracking-input"
      value={value}
      onChange={e => setValue(e.target.value)}
      onBlur={handleBlur}
      placeholder={placeholder}
    />
  );
}

function InternalDateInput({ artwork, field, onUpdate }) {
  const toInputDate = (d) => {
    if (!d) return '';
    const dt = new Date(d);
    return isNaN(dt.getTime()) ? '' : dt.toISOString().slice(0, 10);
  };
  const [value, setValue] = useState(toInputDate(artwork[field]));
  useEffect(() => setValue(toInputDate(artwork[field])), [artwork, field]);
  const handleBlur = () => {
    const newVal = value ? new Date(value) : null;
    const oldVal = artwork[field];
    const same = !newVal && !oldVal;
    const sameDate = newVal && oldVal && new Date(newVal).getTime() === new Date(oldVal).getTime();
    if (!same && !sameDate) onUpdate(artwork._id, field, newVal);
  };
  return (
    <input
      type="date"
      className="internal-tracking-input internal-tracking-date"
      value={value}
      onChange={e => setValue(e.target.value)}
      onBlur={handleBlur}
    />
  );
}

const GROUP_EDIT_FIELDS = [
  { key: 'internalLoanToGallery', label: 'השאלה לגלריה' },
  { key: 'internalLoanToExhibition', label: 'השאלה לתערוכה' },
  { key: 'internalTrackingDate', label: 'עד תאריך' },
  { key: 'internalTrackingLocation', label: 'מיקום' },
  { key: 'internalPhysicalCondition', label: 'מצב פיזי' }
];

function InternalTrackingTable({ artworks: artworksProp, onArtworksUpdate }) {
  const [artworks, setArtworks] = useState(artworksProp || []);
  const [loading, setLoading] = useState(!artworksProp?.length);
  const [saving, setSaving] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [groupEditField, setGroupEditField] = useState('internalTrackingLocation');
  const [groupEditValue, setGroupEditValue] = useState('');
  const [groupEditDate, setGroupEditDate] = useState('');
  const [isGroupApplying, setIsGroupApplying] = useState(false);

  const fetchArtworks = useCallback(async () => {
    if (artworksProp?.length) return;
    setLoading(true);
    try {
      const data = await getArtworks();
      setArtworks(data || []);
      if (onArtworksUpdate) onArtworksUpdate(data);
    } catch (err) {
      console.error('שגיאה בטעינת יצירות:', err);
      setArtworks([]);
    } finally {
      setLoading(false);
    }
  }, [artworksProp, onArtworksUpdate]);

  useEffect(() => {
    if (artworksProp?.length) {
      setArtworks(artworksProp);
      setLoading(false);
    } else {
      fetchArtworks();
    }
  }, [artworksProp, fetchArtworks]);

  const filteredArtworks = searchQuery.trim()
    ? artworks.filter(a =>
        (a.title && a.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (a.artistName && a.artistName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (a.inventory && a.inventory.toString().includes(searchQuery))
      )
    : artworks;

  const handleInternalUpdate = async (artworkId, field, value) => {
    setSaving(artworkId);
    try {
      const data = { [field]: value };
      const updated = await updateArtworkInternal(artworkId, data);
      setArtworks(prev => prev.map(a => a._id === artworkId ? { ...a, ...updated } : a));
      if (onArtworksUpdate) {
        const next = artworks.map(a => a._id === artworkId ? { ...a, ...updated } : a);
        onArtworksUpdate(next);
      }
    } catch (err) {
      console.error('שגיאה בעדכון מעקב:', err);
    } finally {
      setSaving(null);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredArtworks.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredArtworks.map(a => a._id)));
    }
  };

  const handleGroupApply = async () => {
    if (selectedIds.size === 0) return;
    const isDateField = groupEditField === 'internalTrackingDate';
    const value = isDateField ? (groupEditDate ? new Date(groupEditDate) : null) : groupEditValue;
    setIsGroupApplying(true);
    try {
      const ids = Array.from(selectedIds);
      for (const id of ids) {
        await updateArtworkInternal(id, { [groupEditField]: value });
      }
      setArtworks(prev => prev.map(a =>
        ids.includes(a._id) ? { ...a, [groupEditField]: value } : a
      ));
      if (onArtworksUpdate) {
        const next = artworks.map(a =>
          ids.includes(a._id) ? { ...a, [groupEditField]: value } : a
        );
        onArtworksUpdate(next);
      }
      setSelectedIds(new Set());
      setGroupEditValue('');
      setGroupEditDate('');
    } catch (err) {
      console.error('שגיאה בעדכון קבוצתי:', err);
    } finally {
      setIsGroupApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="internal-tracking-loading">
        טוען יצירות...
      </div>
    );
  }

  return (
    <div className="internal-tracking">
      <div className="internal-tracking-notice">
        ℹ️ עדכונים בטבלה זו נשמרים רק ב־MongoDB. אין סנכרון לוורדפרס – מעקב פנימי בלבד.
      </div>

      <div className="internal-tracking-toolbar">
        <div className="internal-tracking-search">
          <label className="form-label">🔍 חיפוש</label>
          <input
            type="text"
            className="form-input internal-tracking-search-input"
            placeholder="חפש לפי כותרת, אמן, מספר קטלוגי..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
        {selectedIds.size > 0 && (
          <div className="internal-tracking-group-edit">
            <span className="internal-tracking-selected-count">
              נבחרו {selectedIds.size} יצירות
            </span>
            <select
              className="form-select internal-tracking-group-select"
              value={groupEditField}
              onChange={e => setGroupEditField(e.target.value)}
            >
              {GROUP_EDIT_FIELDS.map(f => (
                <option key={f.key} value={f.key}>{f.label}</option>
              ))}
            </select>
            {groupEditField === 'internalTrackingDate' ? (
              <input
                type="date"
                className="form-input internal-tracking-group-input"
                value={groupEditDate}
                onChange={e => setGroupEditDate(e.target.value)}
              />
            ) : (
              <input
                type="text"
                className="form-input internal-tracking-group-input"
                placeholder="ערך חדש..."
                value={groupEditValue}
                onChange={e => setGroupEditValue(e.target.value)}
              />
            )}
            <button
              className="btn btn-primary internal-tracking-group-btn"
              onClick={handleGroupApply}
              disabled={isGroupApplying}
            >
              {isGroupApplying ? 'מיישם...' : 'החל על נבחרים'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setSelectedIds(new Set())}
            >
              ביטול בחירה
            </button>
          </div>
        )}
      </div>

      <div className="internal-tracking-table-wrapper">
        <table className="internal-tracking-table">
          <thead>
            <tr>
              <th className="internal-tracking-col-checkbox">
                <input
                  type="checkbox"
                  checked={filteredArtworks.length > 0 && selectedIds.size === filteredArtworks.length}
                  onChange={toggleSelectAll}
                  title="בחר הכל"
                />
              </th>
              <th>תמונה</th>
              <th>כותרת / אמן</th>
              <th>השאלה לגלריה</th>
              <th>השאלה לתערוכה</th>
              <th>עד תאריך </th>
              <th>מיקום</th>
              <th>מצב פיזי</th>
            </tr>
          </thead>
          <tbody>
            {filteredArtworks.length === 0 ? (
              <tr>
                <td colSpan="8" className="internal-tracking-empty">
                  אין יצירות להצגה
                </td>
              </tr>
            ) : (
              filteredArtworks.map(art => {
                const isSold = art.saleStatus === 'נמכר';
                return (
                <tr key={art._id} className={`${saving === art._id ? 'saving' : ''} ${isSold ? 'internal-tracking-sold' : ''}`}>
                  <td className="internal-tracking-col-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(art._id)}
                      onChange={() => toggleSelect(art._id)}
                    />
                  </td>
                  <td className="internal-tracking-img">
                    {art.imageUrl ? (
                      <img src={art.imageUrl} alt={art.altText || art.title} />
                    ) : (
                      <div className="internal-tracking-no-img">🖼️</div>
                    )}
                  </td>
                  <td className="internal-tracking-title">
                    <strong>{art.title || '—'}</strong>
                    {art.artistName && <div className="internal-tracking-artist">{art.artistName}</div>}
                    {isSold && <span className="internal-tracking-sold-badge">נמכרה</span>}
                  </td>
                  <td>
                    <InternalInput
                      artwork={art}
                      field="internalLoanToGallery"
                      onUpdate={handleInternalUpdate}
                      placeholder="—"
                    />
                  </td>
                  <td>
                    <InternalInput
                      artwork={art}
                      field="internalLoanToExhibition"
                      onUpdate={handleInternalUpdate}
                      placeholder="—"
                    />
                  </td>
                  <td>
                    <InternalDateInput
                      artwork={art}
                      field="internalTrackingDate"
                      onUpdate={handleInternalUpdate}
                    />
                  </td>
                  <td>
                    <InternalInput
                      artwork={art}
                      field="internalTrackingLocation"
                      onUpdate={handleInternalUpdate}
                      placeholder="—"
                    />
                  </td>
                  <td>
                    <InternalInput
                      artwork={art}
                      field="internalPhysicalCondition"
                      onUpdate={handleInternalUpdate}
                      placeholder="—"
                    />
                  </td>
                </tr>
              );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default InternalTrackingTable;
