import React from 'react';
import { useAIChat } from '../hooks/useAIChat';
import './AIChat.css';

function AIChat() {
  const {
    messages,
    inputMessage,
    isLoading,
    messagesEndRef,
    inputRef,
    setInputMessage,
    handleSendMessage,
    handleClearChat
  } = useAIChat();

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('he-IL', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="ai-chat-container">
      <div className="ai-chat-header">
        <div className="ai-chat-title">
          <span className="ai-icon">🤖</span>
          <h2>AI Assistant</h2>
        </div>
        <button 
          className="btn btn-secondary btn-sm"
          onClick={handleClearChat}
          title="נקה צ'אט"
        >
          🗑️ נקה
        </button>
      </div>

      <div className="ai-chat-messages">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`ai-message ${message.role} ${message.error ? 'error' : ''}`}
          >
            <div className="ai-message-avatar">
              {message.role === 'user' ? '👤' : '🤖'}
            </div>
            <div className="ai-message-content">
              <div className="ai-message-text">
                {(message.content || '').split('\n').map((line, i, lines) => (
                  <React.Fragment key={i}>
                    {line}
                    {i < lines.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </div>
              <div className="ai-message-time">
                {message.timestamp ? formatTime(message.timestamp) : ''}
              </div>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="ai-message assistant">
            <div className="ai-message-avatar">🤖</div>
            <div className="ai-message-content">
              <div className="ai-message-text">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <form className="ai-chat-input-form" onSubmit={handleSendMessage}>
        <div className="ai-chat-input-wrapper">
          <input
            ref={inputRef}
            type="text"
            className="ai-chat-input"
            placeholder="שאל שאלה או בקש עזרה..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            disabled={isLoading}
            autoFocus
          />
          <button
            type="submit"
            className="ai-chat-send-btn"
            disabled={!inputMessage.trim() || isLoading}
          >
            {isLoading ? (
              <span className="spinner-small"></span>
            ) : (
              '📤'
            )}
          </button>
        </div>
        <div className="ai-chat-suggestions">
          <button
            type="button"
            className="suggestion-btn"
            onClick={() => setInputMessage('איך אני מוסיף יצירה חדשה?')}
            disabled={isLoading}
          >
            💡 איך מוסיפים יצירה?
          </button>
          <button
            type="button"
            className="suggestion-btn"
            onClick={() => setInputMessage('מה הסטטיסטיקות של היצירות?')}
            disabled={isLoading}
          >
            📊 סטטיסטיקות
          </button>
          <button
            type="button"
            className="suggestion-btn"
            onClick={() => setInputMessage('עזור לי לארגן את הקטגוריות')}
            disabled={isLoading}
          >
            📁 ארגון קטגוריות
          </button>
        </div>
      </form>
    </div>
  );
}

export default AIChat;
