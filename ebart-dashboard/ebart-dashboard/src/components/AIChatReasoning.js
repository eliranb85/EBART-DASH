import React, { useState, useRef, useEffect } from 'react';
import { sendAIReasoningMessage } from '../services/aiReasoningService';
import './AIChatReasoning.css';

function AIChatReasoning() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'שלום! אני עוזר AI עם יכולות חשיבה מתקדמות. אני יכול לעזור לך בניתוח מורכב, פתרון בעיות, וחשיבה מעמיקה. איך אני יכול לעזור?',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = {
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputMessage;
    setInputMessage('');
    setIsLoading(true);

    try {
      // שליחה ל-AI עם reasoning
      const response = await sendAIReasoningMessage(currentInput, messages);
      const assistantMessage = {
        role: 'assistant',
        content: response.content,
        reasoning_details: response.reasoning_details,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        role: 'assistant',
        content: 'מצטער, אירעה שגיאה. אנא נסה שוב.',
        timestamp: new Date(),
        error: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleClearChat = () => {
    if (window.confirm('האם אתה בטוח שברצונך למחוק את כל ההודעות?')) {
      setMessages([
        {
          role: 'assistant',
          content: 'שלום! אני עוזר AI עם יכולות חשיבה מתקדמות. אני יכול לעזור לך בניתוח מורכב, פתרון בעיות, וחשיבה מעמיקה. איך אני יכול לעזור?',
          timestamp: new Date()
        }
      ]);
    }
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('he-IL', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="ai-reasoning-container">
      <div className="ai-reasoning-header">
        <div className="ai-reasoning-title">
          <span className="ai-reasoning-icon">🧠</span>
          <h2>AI Reasoning Assistant</h2>
          <span className="ai-reasoning-badge">חשיבה מתקדמת</span>
        </div>
        <button 
          className="btn btn-secondary btn-sm"
          onClick={handleClearChat}
          title="נקה צ'אט"
        >
          🗑️ נקה
        </button>
      </div>

      <div className="ai-reasoning-messages">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`ai-reasoning-message ${message.role} ${message.error ? 'error' : ''}`}
          >
            <div className="ai-reasoning-message-avatar">
              {message.role === 'user' ? '👤' : '🧠'}
            </div>
            <div className="ai-reasoning-message-content">
              <div className="ai-reasoning-message-text">
                {((message.content || '').split('\n')).map((line, i, lines) => (
                  <React.Fragment key={i}>
                    {line}
                    {i < lines.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </div>
              {message.reasoning_details && (
                <div className="ai-reasoning-details">
                  <details>
                    <summary>🔍 תהליך החשיבה (Reasoning)</summary>
                    <pre className="reasoning-content">
                      {JSON.stringify(message.reasoning_details, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
              <div className="ai-reasoning-message-time">
                {message.timestamp ? formatTime(message.timestamp) : ''}
              </div>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="ai-reasoning-message assistant">
            <div className="ai-reasoning-message-avatar">🧠</div>
            <div className="ai-reasoning-message-content">
              <div className="ai-reasoning-message-text">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                <div className="reasoning-indicator">🤔 חושב...</div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <form className="ai-reasoning-input-form" onSubmit={handleSendMessage}>
        <div className="ai-reasoning-input-wrapper">
          <input
            ref={inputRef}
            type="text"
            className="ai-reasoning-input"
            placeholder="שאל שאלה מורכבת או בקש ניתוח מעמיק..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            disabled={isLoading}
            autoFocus
          />
          <button
            type="submit"
            className="ai-reasoning-send-btn"
            disabled={!inputMessage.trim() || isLoading}
          >
            {isLoading ? (
              <span className="spinner-small"></span>
            ) : (
              '📤'
            )}
          </button>
        </div>
        <div className="ai-reasoning-suggestions">
          <button
            type="button"
            className="suggestion-btn"
            onClick={() => setInputMessage('נתח את המכירות של החודש האחרון')}
            disabled={isLoading}
          >
            📊 ניתוח מכירות
          </button>
          <button
            type="button"
            className="suggestion-btn"
            onClick={() => setInputMessage('מה הדרך הטובה ביותר לארגן את הקטגוריות?')}
            disabled={isLoading}
          >
            🎯 פתרון בעיות
          </button>
          <button
            type="button"
            className="suggestion-btn"
            onClick={() => setInputMessage('תן לי המלצות לשיפור המערכת')}
            disabled={isLoading}
          >
            💡 המלצות
          </button>
        </div>
      </form>
    </div>
  );
}

export default AIChatReasoning;

