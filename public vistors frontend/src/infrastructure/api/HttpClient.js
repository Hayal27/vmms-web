/**
 * Enterprise-Grade HTTP Client
 * 
 * Provides centralized HTTP communication with:
 * - Request/Response interceptors
 * - Automatic token management
 * - Error handling and retry logic
 * - Request/Response transformation
 * - Logging and monitoring
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

import { ConfigManager } from '../../core/config/SystemConfig.js';

/**
 * HTTP Client Class
 */
class HttpClient {
  constructor(baseURL = null, options = {}) {
    this.baseURL = baseURL || ConfigManager.get('app.apiBaseUrl', 'http://localhost:5000/api');
    this.timeout = options.timeout || ConfigManager.get('api.timeout', 30000);
    this.retryAttempts = options.retryAttempts || ConfigManager.get('api.retryAttempts', 3);
    this.retryDelay = options.retryDelay || ConfigManager.get('api.retryDelay', 1000);
    
    // Request/Response interceptors
    this.requestInterceptors = [];
    this.responseInterceptors = [];
    this.errorInterceptors = [];
    
    // Default headers
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers,
    };

    // Initialize default interceptors
    this.initializeDefaultInterceptors();
  }

  /**
   * Initialize default interceptors
   */
  initializeDefaultInterceptors() {
    // Request interceptor for authentication
    this.addRequestInterceptor((config) => {
      const token = this.getAuthToken();
      if (token) {
        config.headers = {
          ...config.headers,
          'Authorization': `Bearer ${token}`,
        };
      }
      return config;
    });

    // Request interceptor for logging
    this.addRequestInterceptor((config) => {
      if (ConfigManager.get('environment.enableDebugMode', false) && ConfigManager.get('environment.logLevel', 'info') === 'debug') {
        console.log('🚀 HTTP Request:', {
          method: config.method?.toUpperCase(),
          url: config.url,
          headers: config.headers,
          data: config.data,
        });
      }
      return config;
    });

    // Response interceptor for logging
    this.addResponseInterceptor(
      (response) => {
        if (ConfigManager.get('environment.enableDebugMode', false) && ConfigManager.get('environment.logLevel', 'info') === 'debug') {
          console.log('✅ HTTP Response:', {
            status: response.status,
            statusText: response.statusText,
            url: response.url,
            data: response.data,
          });
        }
        return response;
      },
      (error) => {
        if (ConfigManager.get('environment.enableDebugMode', false)) {
          console.error('❌ HTTP Error:', {
            status: error.status,
            statusText: error.statusText,
            url: error.url,
            message: error.message,
            data: error.data,
          });
        }
        return Promise.reject(error);
      }
    );

    // Response interceptor for token refresh
    this.addResponseInterceptor(
      (response) => response,
      async (error) => {
        if (error.status === 401 && !error.config?._retry) {
          error.config._retry = true;
          
          // Only attempt refresh if we have a refresh token
          const hasRefreshToken = localStorage.getItem('vmms_refresh_token');
          
          if (hasRefreshToken) {
            try {
              await this.refreshToken();
              return this.request(error.config);
            } catch (refreshError) {
              this.handleAuthenticationFailure();
              return Promise.reject(refreshError);
            }
          } else {
            // No refresh token available - just reject without trying to refresh
            // This prevents cascading "No refresh token available" errors
            return Promise.reject(error);
          }
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Add request interceptor
   * @param {Function} interceptor - Request interceptor function
   */
  addRequestInterceptor(interceptor) {
    this.requestInterceptors.push(interceptor);
  }

  /**
   * Add response interceptor
   * @param {Function} onFulfilled - Success handler
   * @param {Function} onRejected - Error handler
   */
  addResponseInterceptor(onFulfilled, onRejected) {
    this.responseInterceptors.push({ onFulfilled, onRejected });
  }

  /**
   * Add error interceptor
   * @param {Function} interceptor - Error interceptor function
   */
  addErrorInterceptor(interceptor) {
    this.errorInterceptors.push(interceptor);
  }

  /**
   * Apply request interceptors
   * @param {Object} config - Request configuration
   * @returns {Object} Modified configuration
   */
  async applyRequestInterceptors(config) {
    let modifiedConfig = { ...config };
    
    for (const interceptor of this.requestInterceptors) {
      try {
        modifiedConfig = await interceptor(modifiedConfig);
      } catch (error) {
        console.error('Request interceptor error:', error);
      }
    }
    
    return modifiedConfig;
  }

  /**
   * Apply response interceptors
   * @param {Object} response - Response object
   * @returns {Object} Modified response
   */
  async applyResponseInterceptors(response) {
    let modifiedResponse = response;
    
    for (const { onFulfilled } of this.responseInterceptors) {
      if (onFulfilled) {
        try {
          modifiedResponse = await onFulfilled(modifiedResponse);
        } catch (error) {
          console.error('Response interceptor error:', error);
        }
      }
    }
    
    return modifiedResponse;
  }

  /**
   * Apply error interceptors
   * @param {Error} error - Error object
   * @returns {Error} Modified error
   */
  async applyErrorInterceptors(error) {
    let modifiedError = error;
    
    // Apply response error interceptors
    for (const { onRejected } of this.responseInterceptors) {
      if (onRejected) {
        try {
          modifiedError = await onRejected(modifiedError);
        } catch (interceptorError) {
          // Only log if it's not a known authentication error
          if (interceptorError.message !== 'No refresh token available' && 
              !(interceptorError.message || '').includes('HTTP 401')) {
            console.error('Error interceptor error:', interceptorError);
          }
        }
      }
    }
    
    // Apply dedicated error interceptors
    for (const interceptor of this.errorInterceptors) {
      try {
        modifiedError = await interceptor(modifiedError);
      } catch (interceptorError) {
        // Only log if it's not a known authentication error
        if (interceptorError.message !== 'No refresh token available' && 
            !(interceptorError.message || '').includes('HTTP 401')) {
          console.error('Error interceptor error:', interceptorError);
        }
      }
    }
    
    return modifiedError;
  }

  /**
   * Make HTTP request with retry logic
   * @param {Object} config - Request configuration
   * @returns {Promise} Response promise
   */
  async request(config) {
    const requestConfig = {
      method: 'GET',
      headers: { ...this.defaultHeaders },
      ...config,
      url: this.buildUrl(config.url),
    };

    // Apply request interceptors
    const finalConfig = await this.applyRequestInterceptors(requestConfig);

    let lastError;
    
    for (let attempt = 0; attempt <= this.retryAttempts; attempt++) {
      try {
        const response = await this.executeRequest(finalConfig);
        return await this.applyResponseInterceptors(response);
      } catch (error) {
        lastError = error;
        
        // Don't retry on certain status codes
        if (this.shouldNotRetry(error.status) || attempt === this.retryAttempts) {
          break;
        }
        
        // Wait before retry
        await this.delay(this.retryDelay * Math.pow(2, attempt));
      }
    }

    // Apply error interceptors and throw
    const processedError = await this.applyErrorInterceptors(lastError);
    throw processedError;
  }

  /**
   * Execute the actual HTTP request
   * @param {Object} config - Request configuration
   * @returns {Promise} Response promise
   */
  async executeRequest(config) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(config.url, {
        method: config.method,
        headers: config.headers,
        body: config.data ? JSON.stringify(config.data) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Parse response
      const responseData = await this.parseResponse(response);
      
      // Create response object
      const responseObject = {
        data: responseData,
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        url: response.url,
        config,
      };

      // Check if response is successful
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
        error.status = response.status;
        error.statusText = response.statusText;
        error.data = responseData;
        error.config = config;
        error.url = response.url;
        throw error;
      }

      return responseObject;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        const timeoutError = new Error('Request timeout');
        timeoutError.status = 408;
        timeoutError.config = config;
        throw timeoutError;
      }
      
      throw error;
    }
  }

  /**
   * Parse response based on content type
   * @param {Response} response - Fetch response
   * @returns {*} Parsed response data
   */
  async parseResponse(response) {
    const contentType = response.headers.get('content-type');
    
    if (contentType?.includes('application/json')) {
      return await response.json();
    } else if (contentType?.includes('text/')) {
      return await response.text();
    } else if (contentType?.includes('application/octet-stream')) {
      return await response.blob();
    } else {
      return await response.text();
    }
  }

  /**
   * Build full URL
   * @param {string} url - Relative or absolute URL
   * @returns {string} Full URL
   */
  buildUrl(url) {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    
    const baseUrl = this.baseURL.endsWith('/') ? this.baseURL.slice(0, -1) : this.baseURL;
    const path = url.startsWith('/') ? url : `/${url}`;
    
    return `${baseUrl}${path}`;
  }

  /**
   * Check if request should not be retried
   * @param {number} status - HTTP status code
   * @returns {boolean} Should not retry
   */
  shouldNotRetry(status) {
    // Don't retry client errors (except 408, 429)
    return status >= 400 && status < 500 && status !== 408 && status !== 429;
  }

  /**
   * Delay execution
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} Delay promise
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get authentication token
   * @returns {string|null} Auth token
   */
  getAuthToken() {
    // Check both token keys for compatibility
    return localStorage.getItem('vmms_auth_token') || localStorage.getItem('token');
  }

  /**
   * Refresh authentication token
   * @returns {Promise} Refresh promise
   */
  async refreshToken() {
    const refreshToken = localStorage.getItem('vmms_refresh_token');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await this.post('/auth/refresh', { refresh_token: refreshToken });
    
    if (response.data.access_token) {
      localStorage.setItem('vmms_auth_token', response.data.access_token);
      if (response.data.refresh_token) {
        localStorage.setItem('vmms_refresh_token', response.data.refresh_token);
      }
    }

    return response;
  }

  /**
   * Handle authentication failure
   */
  handleAuthenticationFailure() {
    localStorage.removeItem('vmms_auth_token');
    localStorage.removeItem('vmms_refresh_token');
    
    // Redirect to login or emit event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:logout'));
    }
  }

  // HTTP Methods
  
  /**
   * GET request
   * @param {string} url - Request URL
   * @param {Object} config - Request configuration
   * @returns {Promise} Response promise
   */
  get(url, config = {}) {
    return this.request({ ...config, method: 'GET', url });
  }

  /**
   * POST request
   * @param {string} url - Request URL
   * @param {*} data - Request data
   * @param {Object} config - Request configuration
   * @returns {Promise} Response promise
   */
  post(url, data = null, config = {}) {
    return this.request({ ...config, method: 'POST', url, data });
  }

  /**
   * PUT request
   * @param {string} url - Request URL
   * @param {*} data - Request data
   * @param {Object} config - Request configuration
   * @returns {Promise} Response promise
   */
  put(url, data = null, config = {}) {
    return this.request({ ...config, method: 'PUT', url, data });
  }

  /**
   * PATCH request
   * @param {string} url - Request URL
   * @param {*} data - Request data
   * @param {Object} config - Request configuration
   * @returns {Promise} Response promise
   */
  patch(url, data = null, config = {}) {
    return this.request({ ...config, method: 'PATCH', url, data });
  }

  /**
   * DELETE request
   * @param {string} url - Request URL
   * @param {Object} config - Request configuration
   * @returns {Promise} Response promise
   */
  delete(url, config = {}) {
    return this.request({ ...config, method: 'DELETE', url });
  }
}

// Create and export default instance
const httpClient = new HttpClient();

export default httpClient;
export { HttpClient };
