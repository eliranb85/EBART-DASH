import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { getArtworkVersions, restoreArtworkVersion } from '../services/api';
import './VersionHistoryModal.css';

const API_BASE = 'http://localhost:5000';

/** שמות שדות בעברית */
const FIELD_LABELS = {
  price: 'מחיר',
  priceIls: 'מחיר (₪)',
  description: 'תיאור',
  quote: 'ציטוט',
  title: 'כותרת',
  saleStatus: 'סטטוס מכירה',
  imageUrl: 'תמונה',
  status: 'סטטוס פרסום',
  year: 'שנה',
  height: 'גובה',
  width: 'רוחב',
  location: 'מיקום',
  artistName: 'שם אמן',
  medium: 'חומר/טכניקה',
  inventory: 'מספר קטלוגי',
  notes: 'הערות',
  order: 'סדר מיון'
};

function VersionHistoryModal({ artworkId, currentArtwork, onClose, onRestored }) {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [versRes, auditRes] = await Promise.all([
          getArtworkVersions(artworkId),
          axios.get(`${API_BASE}/api/audit/${artworkId}`)
        ]);
        setVersions(versRes || []);
        setAuditLogs(auditRes.data || []);
      } catch (err) {
        console.error('שגיאה בטעינת גרסאות:', err);
      } finally {
        setLoading(false);
      }
    };
    if (artworkId) fetchData();
  }, [artworkId]);

  const handleRestore = async (versionId) => {
    if (!window.confirm('האם לשחזר לגרסה זו? היצירה הנוכחית תעודכן.')) return;
    setRestoring(versionId);
    try {
      const restored = await restoreArtworkVersion(artworkId, versionId);
      if (onRestored) onRestored(restored);
      onClose();
    } catch (err) {
      alert('שגיאה בשחזור: ' + (err.response?.data?.error || err.message));
    } finally {
      setRestoring(null);
    }
  };

  /** השוואת גרסה (snapshot) למצב הבא (current או גרסה חדשה יותר) */
  const getDiff = (snapshot, nextState) => {
    const diffs = [];
    const fieldsToCompare = ['price', 'priceIls', 'description', 'quote', 'title', 'saleStatus', 'year', 'location', 'artistName', 'medium', 'inventory', 'notes', 'order'];
    for (const field of fieldsToCompare) {
      const oldVal = snapshot[field];
      const newVal = nextState?.[field];
      if (oldVal === undefined && newVal === undefined) continue;
      const oldStr = oldVal == null ? '' : String(oldVal).trim();
      const newStr = newVal == null ? '' : String(newVal).trim();
      if (oldStr !== newStr) {
        diffs.push({
          field,
          label: FIELD_LABELS[field] || field,
          old: oldVal,
          new: newVal
        });
      }
    }
    return diffs;
  };

  const current = currentArtwork || {};

  return (
    <div className="version-history-modal-overlay" onClick={onClose}>
      <div className="version-history-modal" onClick={e => e.stopPropagation()}>
        <div className="version-history-modal-header">
          <h2>🕓 ניהול גרסאות ליצירה</h2>
          <button className="version-history-close" onClick={onClose}>❌ סגור</button>
        </div>

        <p className="version-history-desc">
          שמירת Snapshot אוטומטי לפני כל שינוי. ניתן להשוות גרסאות ולשחזר לגרסה קודמת.
        </p>

        {loading ? (
          <div className="version-history-loading">טוען...</div>
        ) : versions.length === 0 ? (
          <div className="version-history-empty">
            אין גרסאות שמורות עדיין. לאחר עדכון היצירה יישמר Snapshot אוטומטית.
          </div>
        ) : (
          <div className="version-history-list">
            {versions.map((v, idx) => {
              const nextState = idx === 0 ? current : versions[idx - 1].snapshot;
              const diffs = getDiff(v.snapshot, nextState);
              return (
                <div key={v._id} className="version-history-item">
                  <div className="version-history-item-header">
                    <span className="version-history-date">
                      גרסה מ־{new Date(v.createdAt).toLocaleString('he-IL')}
                    </span>
                    <span className="version-history-by">עודכן ע״י: {v.updatedBy}</span>
                  </div>

                  {diffs.length > 0 && (
                    <div className="version-history-diff">
                      <div className="version-history-diff-title">השוואה (קודם → חדש):</div>
                      {diffs.map((d, i) => (
                        <div key={i} className="version-history-diff-row">
                          <strong>{d.label}:</strong>
                          <span className="diff-old">{d.old == null ? '—' : String(d.old).slice(0, 80)}{String(d.old).length > 80 ? '...' : ''}</span>
                          <span className="diff-arrow">→</span>
                          <span className="diff-new">{d.new == null ? '—' : String(d.new).slice(0, 80)}{String(d.new).length > 80 ? '...' : ''}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    className="btn btn-primary version-history-restore"
                    onClick={() => handleRestore(v._id)}
                    disabled={!!restoring}
                  >
                    {restoring === v._id ? 'משחזר...' : '↩️ שחזר לגרסה זו'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {auditLogs.length > 0 && (
          <details className="version-history-audit">
            <summary>יומן שינויים (Audit Log)</summary>
            <table className="version-history-audit-table">
              <thead>
                <tr>
                  <th>תאריך</th>
                  <th>שדות שהשתנו</th>
                  <th>עודכן ע״י</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map(log => (
                  <tr key={log._id}>
                    <td>{new Date(log.updatedAt).toLocaleString()}</td>
                    <td>{(log.changes || []).map(c => FIELD_LABELS[c] || c).join(', ')}</td>
                    <td>{log.updatedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        )}
      </div>
    </div>
  );
}

export default VersionHistoryModal;
