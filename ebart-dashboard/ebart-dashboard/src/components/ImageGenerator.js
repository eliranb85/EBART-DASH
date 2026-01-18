import React, { useState, useRef } from 'react';
import { generateImage } from '../services/imageGeneratorService';
import './ImageGenerator.css';

function ImageGenerator() {
  const [prompt, setPrompt] = useState('');
  const [generatedImages, setGeneratedImages] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [settings, setSettings] = useState({
    numSteps: 20,
    guidanceScale: 7.5,
    width: 512,
    height: 512
  });
  const [error, setError] = useState(null);
  const [currentImage, setCurrentImage] = useState(null);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setError(null);

    try {
      console.log('🎨 Generating image with prompt:', prompt);
      console.log('🎨 Settings:', settings);
      console.log('🎨 API URL: http://localhost:5000/api/generate-image');
      
      const imageData = await generateImage(prompt, settings);
      
      if (imageData && imageData.imageUrl) {
        const newImage = {
          id: Date.now(),
          prompt: prompt,
          imageUrl: imageData.imageUrl,
          timestamp: new Date(),
          settings: { ...settings }
        };
        setGeneratedImages(prev => [newImage, ...prev]);
        setCurrentImage(newImage);
        setPrompt(''); // נקה את ה-prompt אחרי יצירה מוצלחת
      } else {
        throw new Error('לא התקבלה תמונה מהשרת');
      }
    } catch (err) {
      console.error('❌ Error generating image:', err);
      console.error('❌ Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        statusText: err.response?.statusText
      });
      
      let errorMessage = 'שגיאה ביצירת תמונה';
      if (err.message) {
        errorMessage = err.message;
      }
      
      // אם יש פרטים נוספים, הוסף אותם
      if (err.response?.data) {
        const errorData = err.response.data;
        if (errorData.details) {
          errorMessage += `\n\nפרטים: ${errorData.details}`;
        }
        if (errorData.fullError) {
          errorMessage += `\n\nשגיאה מלאה: ${errorData.fullError.substring(0, 300)}...`;
        }
        if (errorData.instructions) {
          errorMessage += `\n\nהוראות: ${Array.isArray(errorData.instructions) ? errorData.instructions.join('\n') : errorData.instructions}`;
        }
      }
      
      setError(errorMessage);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = (imageUrl, prompt) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `generated-${prompt.substring(0, 20).replace(/[^a-z0-9]/gi, '_')}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveToArtwork = (image) => {
    // פתיחת טאב יצירה חדשה עם התמונה
    const artworkData = {
      title: `יצירה: ${image.prompt}`,
      imageUrl: image.imageUrl,
      description: `תמונה שנוצרה על ידי AI: ${image.prompt}`
    };
    
    // שמירה ב-localStorage כדי שהטאב יצירה חדשה יוכל להשתמש בזה
    localStorage.setItem('pendingArtwork', JSON.stringify(artworkData));
    
    alert('✅ התמונה נשמרה! עבר לטאב "יצירה חדשה" כדי להוסיף אותה כיצירה.');
  };

  return (
    <div className="image-generator-container">
      <div className="image-generator-header">
        <div className="image-generator-title">
          <span className="image-generator-icon">🎨</span>
          <h2>Image Generator - Stable Diffusion</h2>
        </div>
      </div>

      <div className="image-generator-content">
        <div className="image-generator-form-section">
          <form onSubmit={handleGenerate} className="image-generator-form">
            <div className="form-group">
              <label>תיאור התמונה (Prompt) *</label>
              <textarea
                className="prompt-input"
                placeholder="לדוגמה: A majestic lion jumping from a big stone at night"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isGenerating}
                rows="3"
                required
              />
              <div className="prompt-hint">
                💡 טיפ: תאר את התמונה בפירוט - סגנון, צבעים, אור, קומפוזיציה
              </div>
            </div>

            <div className="settings-panel">
              <h3>⚙️ הגדרות</h3>
              <div className="settings-grid">
                <div className="form-group">
                  <label>מספר שלבים (Steps)</label>
                  <input
                    type="number"
                    min="10"
                    max="50"
                    value={settings.numSteps}
                    onChange={(e) => setSettings({ ...settings, numSteps: parseInt(e.target.value) })}
                    disabled={isGenerating}
                  />
                  <small>יותר שלבים = איכות טובה יותר אבל זמן ארוך יותר (מומלץ: 20-30)</small>
                </div>

                <div className="form-group">
                  <label>Guidance Scale</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    step="0.5"
                    value={settings.guidanceScale}
                    onChange={(e) => setSettings({ ...settings, guidanceScale: parseFloat(e.target.value) })}
                    disabled={isGenerating}
                  />
                  <small>כמה המודל צריך לעקוב אחרי ה-prompt</small>
                </div>

                <div className="form-group">
                  <label>רוחב (Width)</label>
                  <select
                    value={settings.width}
                    onChange={(e) => setSettings({ ...settings, width: parseInt(e.target.value) })}
                    disabled={isGenerating}
                  >
                    <option value="512">512px (מומלץ)</option>
                    <option value="768">768px</option>
                  </select>
                  <small>API חינמי מוגבל ל-512-768px</small>
                </div>

                <div className="form-group">
                  <label>גובה (Height)</label>
                  <select
                    value={settings.height}
                    onChange={(e) => setSettings({ ...settings, height: parseInt(e.target.value) })}
                    disabled={isGenerating}
                  >
                    <option value="512">512px (מומלץ)</option>
                    <option value="768">768px</option>
                  </select>
                  <small>API חינמי מוגבל ל-512-768px</small>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary generate-btn"
              disabled={!prompt.trim() || isGenerating}
            >
              {isGenerating ? (
                <>
                  <span className="spinner"></span>
                  מייצר תמונה... (זה יכול לקחת 2-10 דקות בפעם הראשונה)
                </>
              ) : (
                <>
                  🎨 צור תמונה
                </>
              )}
            </button>
            
            {isGenerating && (
              <div className="generation-info">
                <p>⏳ <strong>מייצר תמונה...</strong></p>
                <p>השימוש הוא ב-Hugging Face Inference API (חינמי) - זה יכול לקחת 30-120 שניות.</p>
                <p>אם המודל לא זמין, המערכת תמתין 10 שניות ותנסה שוב.</p>
                <p>אם זה לוקח יותר מ-2 דקות, נסה לרענן את הדף ולנסות שוב.</p>
              </div>
            )}
          </form>

          {error && (
            <div className="error-message">
              ❌ {error}
            </div>
          )}
        </div>

        <div className="image-generator-preview-section">
          {currentImage ? (
            <div className="current-image-preview">
              <h3>תמונה נוכחית</h3>
              <div className="image-preview-container">
                <img src={currentImage.imageUrl} alt={currentImage.prompt} />
                <div className="image-actions">
                  <button
                    className="btn btn-primary"
                    onClick={() => handleDownload(currentImage.imageUrl, currentImage.prompt)}
                  >
                    💾 הורד
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => handleSaveToArtwork(currentImage)}
                  >
                    ➕ שמור כיצירה
                  </button>
                </div>
                <div className="image-info">
                  <strong>Prompt:</strong> {currentImage.prompt}
                  <br />
                  <small>נוצר ב: {new Date(currentImage.timestamp).toLocaleString('he-IL')}</small>
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-preview">
              <div className="empty-preview-icon">🎨</div>
              <div className="empty-preview-text">התמונה שתיווצר תוצג כאן</div>
            </div>
          )}

          {generatedImages.length > 0 && (
            <div className="generated-images-gallery">
              <h3>תמונות שנוצרו ({generatedImages.length})</h3>
              <div className="images-grid">
                {generatedImages.map((image) => (
                  <div key={image.id} className="image-card">
                    <img
                      src={image.imageUrl}
                      alt={image.prompt}
                      onClick={() => setCurrentImage(image)}
                    />
                    <div className="image-card-actions">
                      <button
                        className="btn-icon"
                        onClick={() => handleDownload(image.imageUrl, image.prompt)}
                        title="הורד"
                      >
                        💾
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => handleSaveToArtwork(image)}
                        title="שמור כיצירה"
                      >
                        ➕
                      </button>
                    </div>
                    <div className="image-card-prompt" title={image.prompt}>
                      {image.prompt.length > 50 ? image.prompt.substring(0, 50) + '...' : image.prompt}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ImageGenerator;

