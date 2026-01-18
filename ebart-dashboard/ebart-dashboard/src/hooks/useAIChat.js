import { useState, useRef, useEffect } from 'react';
import { processAIMessage } from '../services/aiMessageHandlers';

const INITIAL_MESSAGE = {
  role: 'assistant',
  content: 'שלום! אני עוזר AI שיכול לעזור לך בניהול היצירות. איך אני יכול לעזור?',
  timestamp: new Date()
};

export function useAIChat() {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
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
      const assistantMessage = await processAIMessage(currentInput);
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('❌ Error sending message:', error);
      console.error('❌ Error details:', {
        message: error.message,
        stack: error.stack
      });
      
      // הודעה מפורטת יותר עם מידע על השגיאה
      let errorContent = 'מצטער, אירעה שגיאה. ';
      if (error.message) {
        if (error.message.includes('HTTP error! status: 404')) {
          errorContent += 'המודל לא נמצא. נסה שוב מאוחר יותר.';
        } else if (error.message.includes('HTTP error! status: 429')) {
          errorContent += 'יותר מדי בקשות. אנא המתן רגע ונסה שוב.';
        } else if (error.message.includes('HTTP error! status: 401')) {
          errorContent += 'בעיית אימות. אנא בדוק את מפתח ה-API.';
        } else if (error.message.includes('Failed to fetch') || error.message.includes('Network')) {
          errorContent += 'בעיית רשת. בדוק את החיבור לאינטרנט.';
        } else {
          errorContent += `שגיאה: ${error.message}`;
        }
      } else {
        errorContent += 'אנא נסה שוב.';
      }
      
      const errorMessage = {
        role: 'assistant',
        content: errorContent,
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
      setMessages([INITIAL_MESSAGE]);
    }
  };

  return {
    messages,
    inputMessage,
    isLoading,
    messagesEndRef,
    inputRef,
    setInputMessage,
    handleSendMessage,
    handleClearChat
  };
};

