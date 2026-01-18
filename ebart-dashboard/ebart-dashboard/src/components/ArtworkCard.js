import React from 'react';

function ArtworkCard({ artwork }) {
  return (
    <div style={{
      border: '1px solid #ccc',
      borderRadius: '12px',
      padding: '1rem',
      background: '#fff'
    }}>
      {artwork.imageUrl && (
        <img src={artwork.imageUrl} alt={artwork.title} style={{ width: '100%', borderRadius: '8px' }} />
      )}
      <h2 style={{ fontSize: '1.2rem', marginTop: '1rem' }}>{artwork.title}</h2>
      <p dangerouslySetInnerHTML={{ __html: artwork.excerpt }} />
      <p><strong>סטטוס:</strong> {artwork.status}</p>
      <p><strong>מחיר:</strong> {artwork.price}</p>
      <p><strong> {artwork.saleStatus}</strong></p>
    </div>
  );
}

export default ArtworkCard;
