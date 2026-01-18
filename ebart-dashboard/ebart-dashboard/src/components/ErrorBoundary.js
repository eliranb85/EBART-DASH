import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // Ignore Script error - it's usually from browser extensions or CORS issues
    if (error && error.message && 
        (error.message === 'Script error.' || error.message === 'Script error')) {
      // Don't trigger error UI for Script errors
      return { hasError: false };
    }
    // Update state so the next render will show the fallback UI.
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Ignore Script error - it's usually from browser extensions or CORS issues
    if (error && error.message && 
        (error.message === 'Script error.' || error.message === 'Script error')) {
      // Don't log or display Script errors
      return;
    }
    
    // Log the error to console
    console.error('❌ ErrorBoundary caught an error:', error, errorInfo);
    this.setState({
      error: error,
      errorInfo: errorInfo
    });

    // You can also log the error to an error reporting service here
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return (
        <div style={{
          padding: '2rem',
          margin: '2rem auto',
          maxWidth: '600px',
          border: '2px solid #FF4444',
          borderRadius: '8px',
          backgroundColor: '#FFF5F5'
        }}>
          <h2 style={{ color: '#FF4444', marginBottom: '1rem' }}>⚠️ שגיאה בטעינת הקומפוננטה</h2>
          <p style={{ marginBottom: '1rem', color: '#666' }}>
            אירעה שגיאה בטעינת חלק מהאפליקציה. נסה לרענן את הדף.
          </p>
          <details style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: '#F5F5F5', borderRadius: '4px' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 'bold', marginBottom: '0.5rem' }}>
              פרטי שגיאה (למפתחים)
            </summary>
            <pre style={{
              overflow: 'auto',
              fontSize: '0.85rem',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}>
              {this.state.error && this.state.error.toString()}
              <br />
              {this.state.errorInfo.componentStack}
            </pre>
          </details>
          <button
            onClick={this.handleReset}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#FF8C69',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '1rem',
              marginRight: '1rem'
            }}
          >
            נסה שוב
          </button>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#4A5568',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '1rem'
            }}
          >
            רענן דף
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

