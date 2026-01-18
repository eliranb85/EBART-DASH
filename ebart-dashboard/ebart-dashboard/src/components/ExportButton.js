import React from 'react';
import axios from 'axios';

function ExportButton() {
  const handleExport = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/artworks/export', {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'artworks_export.xlsx');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('❌ שגיאה ביצוא הקובץ:', err.message);
    }
  };

  return (
    <button onClick={handleExport} style={{ marginBottom: '1rem', padding: '0.5rem 1rem', fontSize: '1rem' }}>
      📤 ייצוא לאקסל
    </button>
  );
}

export default ExportButton;
