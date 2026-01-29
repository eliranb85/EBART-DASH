/**
 * Retry helper with exponential backoff and jitter
 * Handles retries for network errors, 503, 429, and timeouts
 */

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Generate jitter: random value between 0 and maxJitter
 */
const jitter = (maxJitter = 1000) => Math.floor(Math.random() * maxJitter);

/**
 * Retry a function with exponential backoff and jitter
 * @param {Function} fn - Async function to retry
 * @param {Object} options - Retry options
 * @param {number} options.maxRetries - Maximum number of retries (default: 3)
 * @param {number} options.baseDelay - Base delay in ms (default: 1000)
 * @param {number} options.maxDelay - Maximum delay in ms (default: 10000)
 * @param {Function} options.shouldRetry - Function to determine if error should be retried
 * @returns {Promise} Result of the function
 */
async function retryWithBackoff(fn, options = {}) {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 10000,
    shouldRetry = (error) => {
      // Default: retry on 503, 429, network errors, and timeouts
      if (error.response) {
        const status = error.response.status;
        return status === 503 || status === 429;
      }
      // Network errors or timeouts
      return error.code === 'ECONNREFUSED' || 
             error.code === 'ETIMEDOUT' || 
             error.message?.includes('timeout') ||
             error.message?.includes('Network Error');
    }
  } = options;

  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Check if we should retry
      if (attempt === maxRetries || !shouldRetry(error)) {
        throw error;
      }
      
      // Calculate delay with exponential backoff + jitter
      const exponentialDelay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
      const delay = exponentialDelay + jitter(500);
      
      console.log(`⚠️ Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms. Error:`, error.message);
      await sleep(delay);
    }
  }
  
  throw lastError;
}

module.exports = { retryWithBackoff, sleep };
