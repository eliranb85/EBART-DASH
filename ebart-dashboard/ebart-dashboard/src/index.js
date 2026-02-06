import React from 'react';
import ReactDOM from 'react-dom/client';
import 'react-toastify/dist/ReactToastify.css';
import ToastWrapper from './components/ToastWrapper';
import SocketNotifications from './components/SocketNotifications';
import App from './App';
import { DarkModeProvider } from './contexts/DarkModeContext';
import { NotificationProvider } from './contexts/NotificationContext';
import ErrorBoundary from './components/ErrorBoundary';

// Register error handlers early - before any other code runs
// This prevents Script error from being displayed

// Global error handler for unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  // Ignore null/undefined errors and permission policy violations (from browser extensions)
  if (!event.reason || 
      (typeof event.reason === 'string' && event.reason.includes('Permissions policy violation')) ||
      (event.reason && event.reason.message && event.reason.message.includes('Permissions policy'))) {
    return;
  }
  
  // Only log real errors
  if (event.reason) {
    console.error('❌ Unhandled promise rejection:', event.reason);
    console.error('❌ Rejection details:', {
      reason: event.reason,
      promise: event.promise
    });
  }
  // Prevent the default browser error handling
  event.preventDefault();
});

// Global error handler for JavaScript errors
window.addEventListener('error', (event) => {
  // Ignore null errors and permission policy violations (from browser extensions)
  if (!event.error && !event.message) {
    return;
  }
  
  // Filter out permission policy violations (harmless warnings from extensions)
  if (event.message && event.message.includes('Permissions policy violation')) {
    return;
  }
  
  // Filter out Script error (usually means CORS or script loading issues from browser extensions)
  // Script error occurs when browser security (CORS) prevents error details from cross-origin scripts
  if (event.message === 'Script error.' || event.message === 'Script error' || 
      (event.message && event.message.trim() === 'Script error.')) {
    // Script error is typically caused by browser security restrictions (CORS)
    // when errors occur in cross-origin scripts or browser extensions.
    // This is usually harmless and can be safely ignored.
    // Prevent default to suppress the error from appearing in console AND error boundary
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    return false;
  }
  
  // Only log real errors
  if (event.error || event.message) {
    console.error('❌ Global error:', event.error || event.message);
    if (event.error || event.message) {
      console.error('❌ Error details:', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error,
        stack: event.error?.stack
      });
    }
  }
});

// Wrap ReactDOM.render in try-catch to prevent Script errors from reaching ErrorBoundary
try {
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <DarkModeProvider>
          <NotificationProvider>
            <App />
            <SocketNotifications />
            <ToastWrapper />
          </NotificationProvider>
        </DarkModeProvider>
      </ErrorBoundary>
    </React.StrictMode>
  );
} catch (error) {
  // Only log non-Script errors
  if (error && error.message && error.message !== 'Script error.' && error.message !== 'Script error') {
    console.error('❌ Error rendering React app:', error);
  }
}
