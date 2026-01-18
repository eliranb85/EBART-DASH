import React, { useState, useRef } from 'react';
import { analyzeImage } from '../services/imageAnalyzerService';
import './ImageAnalyzer.css';

function ImageAnalyzer() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  const [prompt, setPrompt] = useState('תאר את התמונה בפירוט');
  const fileInputRef = useRef(null);
  const [analysisHistory, setAnalysisHistory] = useState([]);

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('אנא בחר קובץ תמונה בלבד');
      return;
    }

    setSelectedImage(file);
    setError(null);
    setAnalysisResult(null);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedImage || isAnalyzing) return;

    setIsAnalyzing(true);
    setError(null);
    setAnalysisResult(null);

    try {
      console.log('🔍 Analyzing image:', selectedImage.name);
      const result = await analyzeImage(selectedImage, prompt || 'תאר את התמונה בפירוט');

      if (result && result.analysis) {
        const analysisEntry = {
          id: Date.now(),
          image: imagePreview,
          prompt: prompt || 'תאר את התמונה בפירוט',
          result: result.analysis,
          timestamp: new Date()
        };
        
        setAnalysisResult(analysisEntry);
        setAnalysisHistory(prev => [analysisEntry, ...prev]);
      } else {
        throw new Error('לא התקבל ניתוח מהשרת');
      }
    } catch (err) {
      console.error('Error analyzing image:', err);
      setError(err.message || 'שגיאה בניתוח התמונה');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClear = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setAnalysisResult(null);
    setError(null);
    setPrompt('תאר את התמונה בפירוט');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="image-analyzer-container">
      <div className="image-analyzer-header">
        <div className="image-analyzer-title">
          <span className="image-analyzer-icon">🔍</span>
          <h2>Image Analyzer - AI Vision</h2>
        </div>
      </div>

      <div className="image-analyzer-content">
        <div className="image-analyzer-input-section">
          <form onSubmit={handleAnalyze} className="image-analyzer-form">
            <div className="form-group">
              <label>העלה תמונה לניתוח</label>
              <div className="image-upload-area" onClick={() => fileInputRef.current?.click()}>
                {imagePreview ? (
                  <div className="image-preview-wrapper">
                    <img src={imagePreview} alt="Preview" />
                    <div className="image-preview-overlay">
                      <button type="button" className="btn-change-image" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                        🔄 החלף תמונה
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="image-upload-placeholder">
                    <div className="upload-icon">📷</div>
                    <div className="upload-text">לחץ לבחירת תמונה</div>
                    <div className="upload-hint">או גרור וזרוק כאן</div>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  style={{ display: 'none' }}
                />
              </div>
            </div>

            <div className="form-group">
              <label>שאלה/בקשה לניתוח (אופציונלי)</label>
              <textarea
                className="prompt-input"
                placeholder="לדוגמה: תאר את התמונה בפירוט, מה הסגנון האמנותי? מה הצבעים הדומיננטיים?"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isAnalyzing}
                rows="3"
              />
              <div className="prompt-hint">
                💡 טיפ: שאל שאלות ספציפיות כדי לקבל ניתוח מפורט יותר
              </div>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary analyze-btn"
                disabled={!selectedImage || isAnalyzing}
              >
                {isAnalyzing ? (
                  <>
                    <span className="spinner"></span>
                    מנתח תמונה...
                  </>
                ) : (
                  <>
                    🔍 ניתוח תמונה
                  </>
                )}
              </button>
              {selectedImage && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleClear}
                  disabled={isAnalyzing}
                >
                  🗑️ נקה
                </button>
              )}
            </div>
          </form>

          {error && (
            <div className="error-message">
              ❌ {error}
            </div>
          )}
        </div>

        <div className="image-analyzer-result-section">
          {analysisResult ? (
            <div className="analysis-result">
              <h3>תוצאות הניתוח</h3>
              <div className="analysis-content">
                <div className="analyzed-image">
                  <img src={analysisResult.image} alt="Analyzed" />
                </div>
                <div className="analysis-text">
                  <div className="analysis-prompt">
                    <strong>שאלה:</strong> {analysisResult.prompt}
                  </div>
                  <div className="analysis-response">
                    <strong>תשובה:</strong>
                    <div className="response-content">{analysisResult.result}</div>
                  </div>
                  <div className="analysis-timestamp">
                    <small>נוצר ב: {new Date(analysisResult.timestamp).toLocaleString('he-IL')}</small>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-result">
              <div className="empty-result-icon">🔍</div>
              <div className="empty-result-text">העלה תמונה ולחץ על "ניתוח תמונה" כדי לקבל ניתוח מ-AI</div>
            </div>
          )}

          {analysisHistory.length > 0 && (
            <div className="analysis-history">
              <h3>היסטוריית ניתוחים ({analysisHistory.length})</h3>
              <div className="history-list">
                {analysisHistory.slice(1).map((item) => (
                  <div key={item.id} className="history-item" onClick={() => setAnalysisResult(item)}>
                    <img src={item.image} alt="History" />
                    <div className="history-info">
                      <div className="history-prompt">{item.prompt}</div>
                      <div className="history-timestamp">{new Date(item.timestamp).toLocaleString('he-IL')}</div>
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

export default ImageAnalyzer;

