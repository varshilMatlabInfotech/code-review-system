/**
 * Retry utility with exponential backoff and jitter
 */

// Default retry configuration constants
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_INITIAL_DELAY_MS = 2000;
const DEFAULT_MAX_DELAY_MS = 10000;
const DEFAULT_MULTIPLIER = 2;
const JITTER_PERCENTAGE = 0.2; // ±20% jitter

/**
 * Calculate delay with exponential backoff and jitter
 * @param {number} attempt - Current attempt number (0-indexed)
 * @param {number} initialDelay - Initial delay in milliseconds
 * @param {number} maxDelay - Maximum delay in milliseconds
 * @param {number} multiplier - Exponential multiplier
 * @returns {number} Delay in milliseconds
 */
function calculateDelay(attempt, initialDelay, maxDelay, multiplier) {
  const exponentialDelay = initialDelay * Math.pow(multiplier, attempt);
  const delay = Math.min(exponentialDelay, maxDelay);
  
  // Add jitter (±20%) to prevent synchronized retries
  const jitter = delay * JITTER_PERCENTAGE * (Math.random() * 2 - 1);
  return Math.max(0, Math.floor(delay + jitter));
}

/**
 * Determine if a process error should be retried
 * @param {Error} error - The error to check
 * @returns {boolean} True if the error should be retried
 */
function isRetryableProcessError(error) {
  // Don't retry timeout errors - these indicate legitimate timeouts
  if (error.errorType === 'TIMEOUT') {
    return false;
  }
  
  // Don't retry file errors - these indicate missing files, not process issues
  if (error.errorType === 'FILE_ERROR') {
    return false;
  }
  
  // Don't retry permanent process errors
  if (error.errorType === 'PROCESS_ERROR') {
    // Exit code 127: command not found (permanent)
    if (error.exitCode === 127) {
      return false;
    }
    // Exit code 126: command not executable (permanent)
    if (error.exitCode === 126) {
      return false;
    }
    
    // Check for spawn errors that indicate permanent issues
    if (error.originalError) {
      const originalError = error.originalError.toLowerCase();
      // ENOENT could be transient (temporary PATH issues) or permanent (command doesn't exist)
      // We'll retry it, but typically exit code 127 is more definitive
      // EACCES (permission denied) is usually permanent, but could be transient
      // We'll err on the side of retrying for spawn errors
    }
    
    // Retry other process errors (exit codes 1, 130, etc.)
    return true;
  }
  
  // Retry process spawn failures (ENOENT, EACCES, etc.)
  if (error.code === 'ENOENT' || error.code === 'EACCES' || error.code === 'EAGAIN') {
    return true;
  }
  
  // Default: don't retry unknown errors
  return false;
}

/**
 * Retry an async function with exponential backoff
 * @param {Function} fn - Async function to retry
 * @param {Object} options - Retry options
 * @param {number} options.maxRetries - Maximum number of retry attempts (default: 3)
 * @param {number} options.initialDelay - Initial delay in milliseconds (default: 2000)
 * @param {number} options.maxDelay - Maximum delay in milliseconds (default: 10000)
 * @param {number} options.multiplier - Exponential multiplier (default: 2)
 * @param {Function} options.isRetryable - Function to determine if error should be retried (default: always retry)
 * @param {string} options.context - Optional context string for logging
 * @returns {Promise} Result of the function
 */
async function retryWithBackoff(fn, options = {}) {
  const {
    maxRetries = DEFAULT_MAX_RETRIES,
    initialDelay = DEFAULT_INITIAL_DELAY_MS,
    maxDelay = DEFAULT_MAX_DELAY_MS,
    multiplier = DEFAULT_MULTIPLIER,
    isRetryable = () => true,
    context = ''
  } = options;
  
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Check if we should retry this error
      if (!isRetryable(error)) {
        throw error;
      }
      
      // If this was the last attempt, throw the error
      if (attempt === maxRetries) {
        // Add retry information to the error
        const retryError = new Error(
          `${error.message} (failed after ${maxRetries + 1} attempts)`
        );
        retryError.errorType = error.errorType || 'RETRY_EXHAUSTED';
        retryError.candidateName = error.candidateName;
        retryError.codeType = error.codeType;
        retryError.exitCode = error.exitCode;
        retryError.stderr = error.stderr;
        retryError.originalError = error;
        retryError.retryAttempts = maxRetries + 1;
        throw retryError;
      }
      
      // Calculate delay for next attempt
      const delay = calculateDelay(attempt, initialDelay, maxDelay, multiplier);
      
      // Log retry attempt
      const contextStr = context ? ` [${context}]` : '';
      const candidateInfo = error.candidateName ? ` for candidate ${error.candidateName}` : '';
      console.log(
        `Retry attempt ${attempt + 1}/${maxRetries}${contextStr}${candidateInfo}: ` +
        `${error.message || error}. Retrying in ${delay}ms...`
      );
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  // This should never be reached, but TypeScript/ESLint might complain
  throw lastError;
}

module.exports = {
  retryWithBackoff,
  isRetryableProcessError,
  DEFAULT_MAX_RETRIES,
  DEFAULT_INITIAL_DELAY_MS,
  DEFAULT_MAX_DELAY_MS,
  DEFAULT_MULTIPLIER
};

