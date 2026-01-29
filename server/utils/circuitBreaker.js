/**
 * Circuit Breaker implementation
 * Opens after consecutive failures, prevents calls for a period, then allows retry
 */

class CircuitBreaker {
  constructor(options = {}) {
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeout = options.resetTimeout || 10 * 60 * 1000; // 10 minutes
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
  }

  /**
   * Record a successful call
   */
  recordSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
    this.lastFailureTime = null;
  }

  /**
   * Record a failed call
   */
  recordFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    if (this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
      console.log(`🔴 Circuit breaker OPENED after ${this.failureCount} failures`);
    }
  }

  /**
   * Check if circuit breaker allows the call
   * @returns {boolean} true if call is allowed
   */
  canAttempt() {
    // If closed, allow calls
    if (this.state === 'CLOSED') {
      return true;
    }
    
    // If open, check if reset timeout has passed
    if (this.state === 'OPEN') {
      const timeSinceLastFailure = Date.now() - this.lastFailureTime;
      if (timeSinceLastFailure >= this.resetTimeout) {
        // Move to half-open state
        this.state = 'HALF_OPEN';
        console.log(`🟡 Circuit breaker moved to HALF_OPEN state`);
        return true;
      }
      return false;
    }
    
    // If half-open, allow one attempt
    if (this.state === 'HALF_OPEN') {
      return true;
    }
    
    return false;
  }

  /**
   * Get current state
   */
  getState() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      lastFailureTime: this.lastFailureTime,
      timeUntilReset: this.state === 'OPEN' && this.lastFailureTime 
        ? Math.max(0, this.resetTimeout - (Date.now() - this.lastFailureTime))
        : 0
    };
  }

  /**
   * Reset the circuit breaker
   */
  reset() {
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.state = 'CLOSED';
  }
}

// Create singleton instances for different services
const circuitBreakers = {
  artCollection: new CircuitBreaker({ failureThreshold: 5, resetTimeout: 10 * 60 * 1000 }),
  artsy: new CircuitBreaker({ failureThreshold: 5, resetTimeout: 10 * 60 * 1000 }),
  googleVision: new CircuitBreaker({ failureThreshold: 5, resetTimeout: 5 * 60 * 1000 }),
  metMuseum: new CircuitBreaker({ failureThreshold: 5, resetTimeout: 5 * 60 * 1000 }),
  artInstitute: new CircuitBreaker({ failureThreshold: 5, resetTimeout: 5 * 60 * 1000 }),
  clevelandMuseum: new CircuitBreaker({ failureThreshold: 5, resetTimeout: 5 * 60 * 1000 }),
  wikipedia: new CircuitBreaker({ failureThreshold: 5, resetTimeout: 5 * 60 * 1000 })
};

module.exports = { CircuitBreaker, circuitBreakers };
