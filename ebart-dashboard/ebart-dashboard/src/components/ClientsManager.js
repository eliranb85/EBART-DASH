import React, { useState, useEffect } from 'react';
import {
  getClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
  getArtworks,
  updateArtwork
} from '../services/api';
import { useNotifications } from '../contexts/NotificationContext';
import './ClientsManager.css';

function ClientsManager() {
  const { notifyClientLinked } = useNotifications();
  const [clients, setClients] = useState([]);
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientDetail, setClientDetail] = useState(null);
  const [linkDropdownClientId, setLinkDropdownClientId] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    type: 'לקוח',
    email: '',
    phone: '',
    notes: ''
  });

  useEffect(() => {
    fetchClients();
    fetchArtworks();
  }, []);

  useEffect(() => {
    if (selectedClient) {
      loadClientDetail(selectedClient);
    } else {
      setClientDetail(null);
    }
  }, [selectedClient]);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const data = await getClients();
      setClients(data);
    } catch (err) {
      setMessage('❌ שגיאה בטעינת לקוחות: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchArtworks = async () => {
    try {
      const data = await getArtworks();
      setArtworks(data);
    } catch (err) {
      console.error('שגיאה בטעינת יצירות:', err);
    }
  };

  const loadClientDetail = async (clientId) => {
    try {
      const data = await getClient(clientId);
      setClientDetail(data);
    } catch (err) {
      setClientDetail(null);
      setMessage('❌ שגיאה בטעינת פרטי לקוח');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setMessage('');
      await createClient(formData);
      setMessage('✅ לקוח נוצר בהצלחה!');
      setShowForm(false);
      setFormData({ name: '', type: 'לקוח', email: '', phone: '', notes: '' });
      fetchClients();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ שגיאה ביצירת לקוח: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id) => {
    try {
      setLoading(true);
      setMessage('');
      await updateClient(id, formData);
      setMessage('✅ לקוח עודכן בהצלחה!');
      setEditingId(null);
      setShowForm(false);
      setFormData({ name: '', type: 'לקוח', email: '', phone: '', notes: '' });
      fetchClients();
      if (selectedClient === id) {
        loadClientDetail(id);
      }
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ שגיאה בעדכון לקוח: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('האם אתה בטוח שברצונך למחוק את הלקוח? יצירות שנמכרו אליו יתנתקו.')) {
      return;
    }
    try {
      setLoading(true);
      setMessage('');
      await deleteClient(id);
      setMessage('✅ לקוח נמחק בהצלחה!');
      setSelectedClient(null);
      setClientDetail(null);
      fetchClients();
      fetchArtworks();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ שגיאה במחיקת לקוח: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (client) => {
    setEditingId(client._id);
    setFormData({
      name: client.name,
      type: client.type || 'לקוח',
      email: client.email || '',
      phone: client.phone || '',
      notes: client.notes || ''
    });
    setShowForm(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setShowForm(false);
    setFormData({ name: '', type: 'לקוח', email: '', phone: '', notes: '' });
  };

  const linkArtworkToClient = async (artworkId, clientId) => {
    try {
      setLoading(true);
      setLinkDropdownClientId(null);
      const artwork = artworks.find(a => a._id === artworkId);
      const client = clients.find(c => c._id === clientId);
      await updateArtwork(artworkId, {
        saleStatus: 'נמכר',
        soldToClientId: clientId
      });
      notifyClientLinked(artwork?.title, client?.name);
      setMessage('✅ יצירה קושרה ללקוח בהצלחה!');
      fetchArtworks();
      if (selectedClient === clientId) {
        loadClientDetail(clientId);
      }
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ שגיאה בקישור יצירה: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const unlinkArtworkFromClient = async (artworkId) => {
    try {
      setLoading(true);
      await updateArtwork(artworkId, {
        soldToClientId: null,
        saleStatus: 'זמין למכירה'
      });
      setMessage('✅ יצירה התנתקה מהלקוח');
      fetchArtworks();
      if (selectedClient) {
        loadClientDetail(selectedClient);
      }
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage('❌ שגיאה: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const soldArtworks = artworks.filter(a => a.soldToClientId);
  const availableArtworks = artworks.filter(a => !a.soldToClientId);

  return (
    <div className="clients-manager">
      <div className="clients-manager__header">
        <h2>👥 ניהול לקוחות / אספנים</h2>
        <button
          className="btn btn-primary"
          onClick={() => {
            setShowForm(!showForm);
            if (showForm) cancelEdit();
          }}
        >
          {showForm ? '✖️ ביטול' : '➕ לקוח חדש'}
        </button>
      </div>

      {message && (
        <div className={`clients-manager__message ${message.includes('✅') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      {showForm && (
        <div className="clients-manager__form card">
          <h3>{editingId ? '✏️ עריכת לקוח' : '➕ יצירת לקוח חדש'}</h3>
          <form onSubmit={editingId ? (e) => { e.preventDefault(); handleUpdate(editingId); } : handleCreate}>
            <div className="form-group">
              <label className="form-label">שם *</label>
              <input
                className="form-input"
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">סוג</label>
              <select
                className="form-select"
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="לקוח">לקוח</option>
                <option value="אספן">אספן</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">אימייל</label>
              <input
                className="form-input"
                type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">טלפון</label>
              <input
                className="form-input"
                type="tel"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">הערות</label>
              <textarea
                className="form-textarea"
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>
            <div className="clients-manager__form-actions">
              <button className="btn btn-success" type="submit" disabled={loading}>
                {loading ? 'שומר...' : editingId ? '💾 עדכן' : '➕ צור'}
              </button>
              <button className="btn btn-secondary" type="button" onClick={cancelEdit}>
                ביטול
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="clients-manager__content">
        <div className="clients-manager__list card">
          <h3>📋 רשימת לקוחות ({clients.length})</h3>
          {loading && !clients.length ? (
            <div className="clients-manager__loading">
              <div className="spinner"></div>
              <p>טוען לקוחות...</p>
            </div>
          ) : clients.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👥</div>
              <div className="empty-state-text">אין לקוחות</div>
              <div className="empty-state-subtext">צור לקוח חדש כדי להתחיל</div>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>שם</th>
                    <th>סוג</th>
                    <th>אימייל</th>
                    <th>טלפון</th>
                    <th>הערות</th>
                    <th>פעולות</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map(client => {
                    const soldCount = soldArtworks.filter(a =>
                      a.soldToClientId && a.soldToClientId.toString() === client._id
                    ).length;
                    return (
                      <tr
                        key={client._id}
                        className={selectedClient === client._id ? 'selected' : ''}
                        onClick={() => setSelectedClient(selectedClient === client._id ? null : client._id)}
                      >
                        <td><strong>{client.name}</strong></td>
                        <td>{client.type || 'לקוח'}</td>
                        <td>{client.email || '—'}</td>
                        <td>{client.phone || '—'}</td>
                        <td className="clients-manager__notes-cell">{client.notes || '—'}</td>
                        <td onClick={e => e.stopPropagation()}>
                          <div className="clients-manager__actions">
                            <span className="clients-manager__sold-badge" title="יצירות שנמכרו">
                              {soldCount > 0 && `🖼️ ${soldCount}`}
                            </span>
                            <div className="clients-manager__link-dropdown-wrap">
                              <button
                                className="btn btn-primary"
                                onClick={() => setLinkDropdownClientId(linkDropdownClientId === client._id ? null : client._id)}
                                disabled={availableArtworks.length === 0}
                                title={availableArtworks.length === 0 ? 'אין יצירות זמינות לקישור' : 'שייך יצירה שנמכרה ללקוח'}
                              >
                                ➕ שייך יצירה
                              </button>
                              {linkDropdownClientId === client._id && (
                                <div className="clients-manager__link-dropdown">
                                  <select
                                    className="form-select"
                                    autoFocus
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      if (val) linkArtworkToClient(val, client._id);
                                    }}
                                    onBlur={() => setLinkDropdownClientId(null)}
                                  >
                                    <option value="">בחר יצירה לשיוך...</option>
                                    {availableArtworks.map(art => (
                                      <option key={art._id} value={art._id}>
                                        {art.title || 'ללא כותרת'} {art.artistName ? `- ${art.artistName}` : ''}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>
                            <button
                              className="btn btn-secondary"
                              onClick={() => startEdit(client)}
                            >
                              ✏️ ערוך
                            </button>
                            <button
                              className="btn btn-danger"
                              onClick={() => handleDelete(client._id)}
                            >
                              🗑️ מחק
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selectedClient && clientDetail && (
          <div className="clients-manager__detail card">
            <h3>👤 פרטי לקוח</h3>
            <div className="clients-manager__detail-info">
              <p><strong>שם:</strong> {clientDetail.name}</p>
              <p><strong>סוג:</strong> {clientDetail.type || 'לקוח'}</p>
              {clientDetail.email && <p><strong>אימייל:</strong> <a href={`mailto:${clientDetail.email}`}>{clientDetail.email}</a></p>}
              {clientDetail.phone && <p><strong>טלפון:</strong> <a href={`tel:${clientDetail.phone}`}>{clientDetail.phone}</a></p>}
              {clientDetail.notes && <p><strong>הערות:</strong> {clientDetail.notes}</p>}
            </div>

            <h4>🖼️ יצירות שנמכרו ללקוח ({clientDetail.soldArtworks?.length || 0})</h4>
            {clientDetail.soldArtworks?.length > 0 ? (
              <ul className="clients-manager__artworks-list">
                {clientDetail.soldArtworks.map(art => (
                  <li key={art._id} className="clients-manager__artwork-item">
                    {art.imageUrl && (
                      <img src={art.imageUrl} alt="" className="clients-manager__artwork-thumb" />
                    )}
                    <div>
                      <strong>{art.title || 'ללא כותרת'}</strong>
                      {art.artistName && <span> – {art.artistName}</span>}
                      {art.price && <span> • {art.price} {art.currency || ''}</span>}
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => unlinkArtworkFromClient(art._id)}
                    >
                      ניתוק
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="clients-manager__no-artworks">אין יצירות שנמכרו ללקוח זה</p>
            )}

            <>
              <h4>➕ שייך יצירה שנמכרה ללקוח</h4>
              {availableArtworks.length > 0 ? (
                <select
                  className="form-select"
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) {
                      linkArtworkToClient(val, selectedClient);
                      e.target.value = '';
                    }
                  }}
                >
                  <option value="">בחר יצירה לשיוך...</option>
                  {availableArtworks.map(art => (
                    <option key={art._id} value={art._id}>
                      {art.title || 'ללא כותרת'} {art.artistName ? `- ${art.artistName}` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="clients-manager__no-artworks">אין יצירות זמינות לשיוך. כל היצירות כבר משויכות ללקוחות.</p>
              )}
            </>
          </div>
        )}
      </div>
    </div>
  );
}

export default ClientsManager;
