import React, { useEffect, useState } from 'react';
import axios from 'axios';

function AuditLogModal({ artworkId, onClose }) {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/audit/${artworkId}`);
        setLogs(res.data);
      } catch (err) {
        console.error('שגיאה בטעינת היסטוריית שינויים:', err.message);
      }
    };

    if (artworkId) fetchLogs();
  }, [artworkId]);

  return (
    <div style={{
      position: 'fixed',
      top: '10%',
      left: '10%',
      width: '80%',
      height: '80%',
      background: '#fff',
      border: '1px solid #ccc',
      padding: '1rem',
      overflowY: 'scroll',
      zIndex: 9999
    }}>
      <h2>🕓 היסטוריית שינויים</h2>
      <button onClick={onClose} style={{ float: 'left', marginBottom: '1rem' }}>❌ סגור</button>

      {logs.length === 0 ? (
        <p>אין שינויים לתצוגה.</p>
      ) : (
        <table border="1" cellPadding="6" cellSpacing="0" style={{ width: '100%', marginTop: '1rem' }}>
          <thead>
            <tr>
              <th>תאריך</th>
              <th>שדות שהשתנו</th>
              <th>עודכן ע״י</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(log => (
              <tr key={log._id}>
                <td>{new Date(log.updatedAt).toLocaleString()}</td>
                <td>{log.changes.join(', ')}</td>
                <td>{log.updatedBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default AuditLogModal;
