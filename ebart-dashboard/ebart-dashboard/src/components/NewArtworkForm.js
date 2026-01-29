import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { generateTitles } from '../services/artworkTitleService';

function NewArtworkForm({ onCreated }) {
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [price, setPrice] = useState('');
  const [saleStatus, setSaleStatus] = useState('זמין למכירה');
  const [status, setStatus] = useState('publish');
  const [categories, setCategories] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  
  // 🎨 מצב ליצירת שמות אוטומטיים
  const [suggestedTitles, setSuggestedTitles] = useState([]);
  const [generatingTitles, setGeneratingTitles] = useState(false);
  const [showTitleSuggestions, setShowTitleSuggestions] = useState(false);

  // meta fields
  const [height, setHeight] = useState('');
  const [width, setWidth] = useState('');
  const [year, setYear] = useState('');
  const [unit, setUnit] = useState('cm');
  const [currency, setCurrency] = useState('USD');
  const [inventory, setInventory] = useState('');
  const [location, setLocation] = useState('');
  const [artistName, setArtistName] = useState('');
  const [medium, setMedium] = useState('');
  const [description, setDescription] = useState('');
  const [quote, setQuote] = useState('');
  const [cta, setCta] = useState('');
  const [cta2, setCta2] = useState('');
  const [order, setOrder] = useState('');
  const [priceIls, setPriceIls] = useState('');

  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await axios.get('https://ebartocp.com/wp-json/wp/v2/artwork_category?per_page=100');
        setCategories(res.data);
      } catch (err) {
        console.error('שגיאה בטעינת קטגוריות:', err.message);
      }
    }
    fetchCategories();
  }, []);

  // 🎨 יצירת שמות אוטומטיים
  const handleGenerateTitles = async () => {
    setGeneratingTitles(true);
    setSuggestedTitles([]);
    
    try {
      // הכנת נתוני היצירה ליצירת שמות
      const artworkData = {
        title: title || 'ללא כותרת',
        description: excerpt || description,
        type: medium,
        price: price,
        emotion: quote
      };
      
      // 🖼️ המרת התמונה ל-base64 אם קיימת
      let imageBase64 = null;
      if (image) {
        imageBase64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(image);
        });
        console.log('🖼️ תמונה הומרה ל-base64');
      }
      
      console.log('🎨 מבקש שמות ליצירה:', artworkData);
      console.log('🖼️ כולל ניתוח תמונה:', !!imageBase64);
      
      const result = await generateTitles(artworkData, imageBase64);
      
      if (result.success && result.titles) {
        setSuggestedTitles(result.titles);
        setShowTitleSuggestions(true);
        setMessage(
          imageBase64 
            ? '✅ נוצרו ' + result.titles.length + ' הצעות לשם על פי התמונה!' 
            : '✅ נוצרו ' + result.titles.length + ' הצעות לשם!'
        );
      } else {
        setMessage('⚠️ לא התקבלו הצעות לשם');
      }
      
    } catch (error) {
      console.error('❌ שגיאה ביצירת שמות:', error);
      setMessage('❌ שגיאה: ' + error.message);
    } finally {
      setGeneratingTitles(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!image) return alert('יש לבחור תמונה');
    if (selectedCategories.length === 0) return alert('יש לבחור לפחות קטגוריה אחת');

    setLoading(true);
    setMessage('');

    let mediaId = null;
    let imageUrl = '';

    try {
      const formData = new FormData();
      formData.append('image', image);

      const uploadRes = await axios.post('http://localhost:5000/api/media-upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      imageUrl = uploadRes.data.url;
      mediaId = uploadRes.data.id;

      console.log('✅ תמונה עלתה:', imageUrl, 'ID:', mediaId);
    } catch (err) {
      console.error('❌ שגיאה בהעלאת תמונה:', err);
      alert('שגיאה בהעלאת תמונה לשרת: ' + (err.response?.data?.message || err.message));
      setLoading(false);
      return;
    }

    try {
      // שמירה ב־Mongo
      const mongoRes = await axios.post('http://localhost:5000/api/artworks', {
        title,
        excerpt,
        price,
        priceIls,
        saleStatus,
        status,
        imageUrl,
        wpMediaId: mediaId,
        categories: selectedCategories,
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
      });

      // שליחה לוורדפרס
      const wpToken = process.env.REACT_APP_WP_JWT_TOKEN;
      const wpPost = await axios.post(
        'https://ebartocp.com/wp-json/wp/v2/gallery_artwork',
        {
          title,
          excerpt,
          status,
          featured_media: mediaId,
          artwork_category: selectedCategories.map(Number),
          meta: {
            _artwork_price: String(price),
            _artwork_price_ils: String(priceIls),
            _artwork_is_sold: saleStatus === 'נמכר' ? '1' : '0',
            _artwork_height: height,
            _artwork_width: width,
            _artwork_year: year,
            _artwork_dimensions_unit: unit,
            _artwork_currency: currency,
            _artwork_inventory_number: inventory,
            _artwork_location: location,
            _artwork_artist_name: artistName,
            _artwork_medium: medium,
            _artwork_description: description,
            _artwork_quote: quote,
            _artwork_cta: cta,
            _artwork_cta_2: cta2,
            _artwork_order: String(order)
          }
        },
        {
          headers: {
            Authorization: `Bearer ${wpToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('✅ פוסט נוצר בוורדפרס:', wpPost.data.id);

      onCreated(mongoRes.data);
      setMessage('✅ היצירה נוספה בהצלחה!');
      setTitle('');
      setExcerpt('');
      setPrice('');
      setSaleStatus('זמין למכירה');
      setStatus('publish');
      setSelectedCategories([]);
      setImage(null);
      setPreview(null);
      setHeight('');
      setWidth('');
      setYear('');
      setUnit('cm');
      setCurrency('USD');
      setInventory('');
      setLocation('');
      setArtistName('');
      setMedium('');
      setDescription('');
      setQuote('');
      setCta('');
      setCta2('');
      setOrder('');
      setPriceIls('');
    } catch (err) {
      console.error('❌ שגיאה בשמירה:', err);
      alert('❌ שגיאה בשמירה: ' + (err.response?.data?.message || err.message));
    }

    setLoading(false);
  };

  return (
    <form onSubmit={handleCreate}>

      <div className="form-group">
        <label className="form-label">כותרת *</label>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input 
            className="form-input" 
            style={{ flex: 1 }}
            value={title} 
            onChange={e => setTitle(e.target.value)} 
            required 
          />
          <button
            type="button"
            onClick={handleGenerateTitles}
            disabled={generatingTitles}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#8b5cf6',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: generatingTitles ? 'not-allowed' : 'pointer',
              whiteSpace: 'nowrap',
              fontSize: '0.9rem',
              opacity: generatingTitles ? 0.6 : 1
            }}
          >
            {generatingTitles ? '🔄 מייצר...' : '🎨 הצע שמות'}
          </button>
        </div>
        
        {/* 📋 הצעות שמות */}
        {showTitleSuggestions && suggestedTitles.length > 0 && (
          <div style={{
            marginTop: '0.5rem',
            padding: '1rem',
            backgroundColor: '#f3e8ff',
            borderRadius: '8px',
            border: '2px solid #8b5cf6'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '0.5rem'
            }}>
              <strong style={{ color: '#6b21a8' }}>הצעות לשם:</strong>
              <button
                type="button"
                onClick={() => setShowTitleSuggestions(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                  color: '#6b21a8'
                }}
              >
                ✕
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {suggestedTitles.map((suggestedTitle, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setTitle(suggestedTitle);
                    setShowTitleSuggestions(false);
                    setMessage('✅ נבחר השם: ' + suggestedTitle);
                  }}
                  style={{
                    padding: '0.75rem',
                    backgroundColor: 'white',
                    border: '1px solid #c4b5fd',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    textAlign: 'right',
                    transition: 'all 0.2s',
                    color: '#1f2937'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.backgroundColor = '#e9d5ff';
                    e.target.style.borderColor = '#8b5cf6';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.backgroundColor = 'white';
                    e.target.style.borderColor = '#c4b5fd';
                  }}
                >
                  {suggestedTitle}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="form-group">
        <label className="form-label">תיאור / תקציר</label>
        <textarea className="form-textarea" value={excerpt} onChange={e => setExcerpt(e.target.value)} rows={3} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="form-group">
          <label className="form-label">מחיר ({currency}) *</label>
          <input className="form-input" type="number" value={price} onChange={e => setPrice(e.target.value)} required />
        </div>
        <div className="form-group">
          <label className="form-label">מחיר בשקלים (₪)</label>
          <input className="form-input" type="number" value={priceIls} onChange={e => setPriceIls(e.target.value)} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="form-group">
          <label className="form-label">סטטוס פרסום</label>
          <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="publish">מוכן לפרסום</option>
            <option value="draft">טיוטה</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">סטטוס מכירה</label>
          <select className="form-select" value={saleStatus} onChange={e => setSaleStatus(e.target.value)}>
            <option value="זמין למכירה">זמין למכירה</option>
            <option value="נמכר">נמכר</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">קטגוריות *</label>
        <select className="form-select" multiple value={selectedCategories} onChange={e =>
          setSelectedCategories(Array.from(e.target.selectedOptions, option => option.value))
        } style={{ minHeight: '100px' }}>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
        <small style={{ color: '#666', fontSize: '0.85rem' }}>החזק Ctrl (או Cmd ב-Mac) כדי לבחור מספר קטגוריות</small>
      </div>

      <hr style={{ margin: '2rem 0', border: 'none', borderTop: '1px solid #e0e0e0' }} />
      <h3 style={{ marginBottom: '1.5rem', color: '#333' }}>🧩 פרטים נוספים</h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
        <div className="form-group">
          <label className="form-label">גובה</label>
          <input className="form-input" value={height} onChange={e => setHeight(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">רוחב</label>
          <input className="form-input" value={width} onChange={e => setWidth(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">שנה</label>
          <input className="form-input" value={year} onChange={e => setYear(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">יחידת מידה</label>
          <select className="form-select" value={unit} onChange={e => setUnit(e.target.value)}>
            <option value="cm">cm</option>
            <option value="in">אינץ'</option>
            <option value="mm">mm</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">מטבע</label>
          <select className="form-select" value={currency} onChange={e => setCurrency(e.target.value)}>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
            <option value="JPY">JPY</option>
            <option value="ILS">ILS</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">מספר קטלוגי</label>
          <input className="form-input" value={inventory} onChange={e => setInventory(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">מיקום היצירה</label>
          <input className="form-input" value={location} onChange={e => setLocation(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">שם אמן</label>
          <input className="form-input" value={artistName} onChange={e => setArtistName(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">חומר/טכניקה</label>
          <input className="form-input" value={medium} onChange={e => setMedium(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">סדר מיון</label>
          <input className="form-input" type="number" value={order} onChange={e => setOrder(e.target.value)} />
        </div>
      </div>

      <div className="form-group" style={{ marginTop: '1rem' }}>
        <label className="form-label">תיאור</label>
        <textarea className="form-textarea" value={description} onChange={e => setDescription(e.target.value)} rows={4} />
      </div>
      <div className="form-group">
        <label className="form-label">ציטוט</label>
        <textarea className="form-textarea" value={quote} onChange={e => setQuote(e.target.value)} rows={3} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="form-group">
          <label className="form-label">CTA</label>
          <input className="form-input" value={cta} onChange={e => setCta(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">CTA 2</label>
          <input className="form-input" value={cta2} onChange={e => setCta2(e.target.value)} />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">תמונה *</label>
        <input 
          className="form-input" 
          type="file" 
          accept="image/*" 
          onChange={e => {
            const file = e.target.files[0];
            setImage(file);
            setPreview(URL.createObjectURL(file));
          }} 
        />
        {preview && (
          <div className="image-preview" style={{ marginTop: '1rem', maxWidth: '300px' }}>
            <img src={preview} alt="תצוגה מקדימה" />
          </div>
        )}
      </div>

      <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? (
            <>
              <span className="spinner"></span>
              יוצר...
            </>
          ) : (
            <>
              📤 צור יצירה
            </>
          )}
        </button>
        {message && (
          <div className={`sync-status ${message.includes('✅') ? 'success' : 'error'}`} style={{ margin: 0 }}>
            {message}
          </div>
        )}
      </div>
    </form>
  );
}

export default NewArtworkForm;
