import React from 'react';

function Analytics({ artworks }) {
  const total = artworks.length;
  const sold = artworks.filter(a => a.saleStatus === 'נמכר').length;
  const available = artworks.filter(a => a.saleStatus === 'זמין למכירה').length;
  const totalPrice = artworks.reduce((acc, art) => acc + (Number(art.price) || 0), 0);

  return (
    <div className="analytics-inner" style={{ marginBottom: '2rem', padding: '1rem', borderRadius: '8px' }}>
      <h2>📊 נתוני אנליטיקה</h2>
      <p>סה״כ יצירות: <strong>{total}</strong></p>
      <p>🟢 זמינות למכירה: <strong>{available}</strong></p>
      <p>🔴 נמכרו: <strong>{sold}</strong></p>
      <p>💰 סכום כולל של מחירים: <strong>{totalPrice.toLocaleString()} ₪</strong></p>
    </div>
  );
}

export default Analytics;
