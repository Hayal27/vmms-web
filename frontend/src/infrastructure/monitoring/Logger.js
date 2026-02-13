/**
 * Enterprise-Grade Logger
 * 
 * Centralized logging system with:
 * - Multiple log levels
 * - Remote logging support
 * - Structured logging
 * - Performance monitoring
 * - Error tracking
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

import { ConfigManager } from '../../core/config/SystemConfig.js';

/**
 * Log Levels
 */
export const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
  TRACE: 4,
};

/**
 * Logger Class
 */
class Logger {
  constructor() {
    this.level = this.getLogLevel();
    this.remoteEndpoint = ConfigManager.get('logging.remoteEndpoint', '');
    this.enableConsole = ConfigManager.get('logging.enableConsole', true);
    this.enableRemote = ConfigManager.get('logging.enableRemote', false);
    this.buffer = [];
    this.maxBufferSize = 100;
    this.flushInterval = 5000; // 5 seconds
    
    this.initializeRemoteLogging();
  }

  /**
   * Get current log level from configuration
   * @returns {number} Log level
   */
  getLogLevel() {
    const levelName = (ConfigManager.get('environment.logLevel', 'info')).toUpperCase();
    return LOG_LEVELS[levelName] ?? LOG_LEVELS.INFO;
  }

  /**
   * Initialize remote logging
   */
  initializeRemoteLogging() {
    if (this.enableRemote && this.remoteEndpoint) {
      // Flush buffer periodically
      setInterval(() => {
        this.flushBuffer();
      }, this.flushInterval);

      // Flush buffer on page unload
      if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', () => {
          this.flushBuffer();
        });
      }
    }
  }

  /**
   * Create log entry
   * @param {number} level - Log level
   * @param {string} message - Log message
   * @param {*} data - Additional data
   * @param {Object} context - Log context
   * @returns {Object} Log entry
   */
  createLogEntry(level, message, data = null, context = {}) {
    const timestamp = new Date().toISOString();
    const levelName = Object.keys(LOG_LEVELS).find(key => LOG_LEVELS[key] === level);
    
    return {
      timestamp,
      level: levelName,
      message,
      data,
      context: {
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        url: typeof window !== 'undefined' ? window.location.href : null,
        userId: context.userId || null,
        sessionId: context.sessionId || this.getSessionId(),
        ...context,
      },
    };
  }

  /**
   * Log message
   * @param {number} level - Log level
   * @param {string} message - Log message
   * @param {*} data - Additional data
   * @param {Object} context - Log context
   */
  log(level, message, data = null, context = {}) {
    if (level > this.level) {
      return; // Skip if level is higher than configured
    }

    const logEntry = this.createLogEntry(level, message, data, context);

    // Console logging
    if (this.enableConsole) {
      this.logToConsole(logEntry);
    }

    // Remote logging
    if (this.enableRemote) {
      this.addToBuffer(logEntry);
    }
  }

  /**
   * Log to console
   * @param {Object} logEntry - Log entry
   */
  logToConsole(logEntry) {
    const { level, message, data, timestamp } = logEntry;
    const prefix = `[${timestamp}] [${level}]`;

    switch (level) {
      case 'ERROR':
        console.error(prefix, message, data);
        break;
      case 'WARN':
        console.warn(prefix, message, data);
        break;
      case 'INFO':
        console.info(prefix, message, data);
        break;
      case 'DEBUG':
        console.debug(prefix, message, data);
        break;
      case 'TRACE':
        console.trace(prefix, message, data);
        break;
      default:
        console.log(prefix, message, data);
    }
  }

  /**
   * Add log entry to buffer for remote logging
   * @param {Object} logEntry - Log entry
   */
  addToBuffer(logEntry) {
    this.buffer.push(logEntry);

    // Flush buffer if it's full
    if (this.buffer.length >= this.maxBufferSize) {
      this.flushBuffer();
    }
  }

  /**
   * Flush buffer to remote endpoint
   */
  async flushBuffer() {
    if (this.buffer.length === 0 || !this.remoteEndpoint) {
      return;
    }

    const logs = [...this.buffer];
    this.buffer = [];

    try {
      await fetch(this.remoteEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ logs }),
      });
    } catch (error) {
      // Failed to send logs - add them back to buffer
      this.buffer.unshift(...logs);
      console.error('Failed to send logs to remote endpoint:', error);
    }
  }

  /**
   * Get or generate session ID
   * @returns {string} Session ID
   */
  getSessionId() {
    if (typeof window !== 'undefined') {
      let sessionId = sessionStorage.getItem('logger_session_id');
      if (!sessionId) {
        sessionId = this.generateId();
        sessionStorage.setItem('logger_session_id', sessionId);
      }
      return sessionId;
    }
    return this.generateId();
  }

  /**
   * Generate unique ID
   * @returns {string} Unique ID
   */
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Public logging methods

  /**
   * Log error message
   * @param {string} message - Error message
   * @param {*} data - Additional data
   * @param {Object} context - Log context
   */
  error(message, data = null, context = {}) {
    this.log(LOG_LEVELS.ERROR, message, data, context);
  }

  /**
   * Log warning message
   * @param {string} message - Warning message
   * @param {*} data - Additional data
   * @param {Object} context - Log context
   */
  warn(message, data = null, context = {}) {
    this.log(LOG_LEVELS.WARN, message, data, context);
  }

  /**
   * Log info message
   * @param {string} message - Info message
   * @param {*} data - Additional data
   * @param {Object} context - Log context
   */
  info(message, data = null, context = {}) {
    this.log(LOG_LEVELS.INFO, message, data, context);
  }

  /**
   * Log debug message
   * @param {string} message - Debug message
   * @param {*} data - Additional data
   * @param {Object} context - Log context
   */
  debug(message, data = null, context = {}) {
    this.log(LOG_LEVELS.DEBUG, message, data, context);
  }

  /**
   * Log trace message
   * @param {string} message - Trace message
   * @param {*} data - Additional data
   * @param {Object} context - Log context
   */
  trace(message, data = null, context = {}) {
    this.log(LOG_LEVELS.TRACE, message, data, context);
  }

  /**
   * Log API request
   * @param {string} method - HTTP method
   * @param {string} url - Request URL
   * @param {*} data - Request data
   * @param {Object} context - Log context
   */
  apiRequest(method, url, data = null, context = {}) {
    this.debug(`API Request: ${method} ${url}`, { data }, { 
      type: 'api_request',
      method,
      url,
      ...context 
    });
  }

  /**
   * Log API response
   * @param {string} method - HTTP method
   * @param {string} url - Request URL
   * @param {number} status - Response status
   * @param {*} data - Response data
   * @param {number} duration - Request duration
   * @param {Object} context - Log context
   */
  apiResponse(method, url, status, data = null, duration = null, context = {}) {
    const level = status >= 400 ? LOG_LEVELS.ERROR : LOG_LEVELS.DEBUG;
    this.log(level, `API Response: ${method} ${url} - ${status}`, { data, duration }, {
      type: 'api_response',
      method,
      url,
      status,
      duration,
      ...context
    });
  }

  /**
   * Log user action
   * @param {string} action - User action
   * @param {*} data - Action data
   * @param {Object} context - Log context
   */
  userAction(action, data = null, context = {}) {
    this.info(`User Action: ${action}`, data, {
      type: 'user_action',
      action,
      ...context
    });
  }

  /**
   * Log performance metric
   * @param {string} metric - Metric name
   * @param {number} value - Metric value
   * @param {string} unit - Metric unit
   * @param {Object} context - Log context
   */
  performance(metric, value, unit = 'ms', context = {}) {
    this.debug(`Performance: ${metric} = ${value}${unit}`, null, {
      type: 'performance',
      metric,
      value,
      unit,
      ...context
    });
  }

  /**
   * Log component lifecycle event
   * @param {string} component - Component name
   * @param {string} event - Lifecycle event
   * @param {*} data - Event data
   * @param {Object} context - Log context
   */
  componentLifecycle(component, event, data = null, context = {}) {
    this.trace(`Component ${component}: ${event}`, data, {
      type: 'component_lifecycle',
      component,
      event,
      ...context
    });
  }

  /**
   * Create child logger with context
   * @param {Object} context - Default context
   * @returns {Object} Child logger
   */
  createChild(context = {}) {
    const parentLogger = this;
    
    return {
      error: (message, data, childContext) => 
        parentLogger.error(message, data, { ...context, ...childContext }),
      warn: (message, data, childContext) => 
        parentLogger.warn(message, data, { ...context, ...childContext }),
      info: (message, data, childContext) => 
        parentLogger.info(message, data, { ...context, ...childContext }),
      debug: (message, data, childContext) => 
        parentLogger.debug(message, data, { ...context, ...childContext }),
      trace: (message, data, childContext) => 
        parentLogger.trace(message, data, { ...context, ...childContext }),
      apiRequest: (method, url, data, childContext) => 
        parentLogger.apiRequest(method, url, data, { ...context, ...childContext }),
      apiResponse: (method, url, status, data, duration, childContext) => 
        parentLogger.apiResponse(method, url, status, data, duration, { ...context, ...childContext }),
      userAction: (action, data, childContext) => 
        parentLogger.userAction(action, data, { ...context, ...childContext }),
      performance: (metric, value, unit, childContext) => 
        parentLogger.performance(metric, value, unit, { ...context, ...childContext }),
      componentLifecycle: (component, event, data, childContext) => 
        parentLogger.componentLifecycle(component, event, data, { ...context, ...childContext }),
    };
  }
}

// Create and export singleton instance
const logger = new Logger();

export default logger;
export { Logger };
