/**
 * Infrastructure Monitoring Module
 * 
 * Centralized monitoring and observability providing:
 * - Structured logging with multiple levels
 * - Performance monitoring
 * - Error tracking and reporting
 * - Analytics integration
 * - Health monitoring
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

export { default as Logger, LOG_LEVELS } from './Logger.js';
export { Logger as LoggerClass } from './Logger.js';

import Logger from './Logger.js';
import { ConfigManager } from '../../core/config/SystemConfig.js';

/**
 * Performance Monitor
 */
export const PerformanceMonitor = {
  /**
   * Start performance measurement
   * @param {string} name - Measurement name
   * @returns {Function} End measurement function
   */
  start: (name) => {
    const startTime = performance.now();
    
    return () => {
      const endTime = performance.now();
      const duration = endTime - startTime;
      Logger.performance(name, duration, 'ms');
      return duration;
    };
  },

  /**
   * Measure function execution time
   * @param {string} name - Measurement name
   * @param {Function} fn - Function to measure
   * @returns {*} Function result
   */
  measure: async (name, fn) => {
    const end = PerformanceMonitor.start(name);
    try {
      const result = await fn();
      end();
      return result;
    } catch (error) {
      end();
      throw error;
    }
  },

  /**
   * Monitor component render time
   * @param {string} componentName - Component name
   * @returns {Function} End measurement function
   */
  startRender: (componentName) => {
    return PerformanceMonitor.start(`render_${componentName}`);
  },

  /**
   * Monitor API call performance
   * @param {string} endpoint - API endpoint
   * @returns {Function} End measurement function
   */
  startApiCall: (endpoint) => {
    return PerformanceMonitor.start(`api_${endpoint}`);
  },

  /**
   * Get performance metrics
   * @returns {Object} Performance metrics
   */
  getMetrics: () => {
    if (typeof performance !== 'undefined' && performance.getEntriesByType) {
      return {
        navigation: performance.getEntriesByType('navigation')[0],
        paint: performance.getEntriesByType('paint'),
        resource: performance.getEntriesByType('resource'),
        measure: performance.getEntriesByType('measure'),
      };
    }
    return {};
  },
};

/**
 * Error Monitor
 */
export const ErrorMonitor = {
  /**
   * Initialize error monitoring
   */
  initialize: () => {
    if (typeof window !== 'undefined') {
      // Global error handler
      window.addEventListener('error', (event) => {
        Logger.error('Global Error', {
          message: event.message,
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          stack: event.error?.stack,
        }, { type: 'global_error' });
      });

      // Unhandled promise rejection handler
      window.addEventListener('unhandledrejection', (event) => {
        Logger.error('Unhandled Promise Rejection', {
          reason: event.reason,
          stack: event.reason?.stack,
        }, { type: 'unhandled_rejection' });
      });
    }
  },

  /**
   * Report error
   * @param {Error} error - Error object
   * @param {Object} context - Error context
   */
  reportError: (error, context = {}) => {
    Logger.error('Application Error', {
      message: error.message,
      stack: error.stack,
      name: error.name,
    }, {
      type: 'application_error',
      ...context,
    });
  },

  /**
   * Report API error
   * @param {Error} error - Error object
   * @param {string} endpoint - API endpoint
   * @param {Object} context - Error context
   */
  reportApiError: (error, endpoint, context = {}) => {
    Logger.error('API Error', {
      message: error.message,
      status: error.status,
      statusText: error.statusText,
      endpoint,
      data: error.data,
    }, {
      type: 'api_error',
      endpoint,
      ...context,
    });
  },

  /**
   * Report component error
   * @param {Error} error - Error object
   * @param {string} componentName - Component name
   * @param {Object} context - Error context
   */
  reportComponentError: (error, componentName, context = {}) => {
    Logger.error('Component Error', {
      message: error.message,
      stack: error.stack,
      componentName,
    }, {
      type: 'component_error',
      component: componentName,
      ...context,
    });
  },
};

/**
 * Analytics Monitor
 */
export const AnalyticsMonitor = {
  /**
   * Initialize analytics
   */
  initialize: () => {
    const analyticsEnabled = ConfigManager.get('features.analytics.enabled', true);
    if (analyticsEnabled && typeof window !== 'undefined') {
      // Initialize Google Analytics or other analytics service
      AnalyticsMonitor.setupGoogleAnalytics();
    }
  },

  /**
   * Setup Google Analytics
   */
  setupGoogleAnalytics: () => {
    // Placeholder for Google Analytics setup
    // In production, load the actual GA script
    Logger.info('Analytics initialized');
  },

  /**
   * Track page view
   * @param {string} path - Page path
   * @param {string} title - Page title
   */
  trackPageView: (path, title) => {
    const analyticsEnabled = ConfigManager.get('features.analytics.enabled', true);
    if (analyticsEnabled) {
      Logger.info('Page View', { path, title }, { type: 'page_view' });
      
      // Send to analytics service
      if (typeof window !== 'undefined' && window.gtag) {
        window.gtag('config', 'GA_TRACKING_ID', {
          page_title: title,
          page_location: window.location.href,
        });
      }
    }
  },

  /**
   * Track user event
   * @param {string} action - Event action
   * @param {string} category - Event category
   * @param {string} label - Event label
   * @param {number} value - Event value
   */
  trackEvent: (action, category = 'User', label = null, value = null) => {
    const analyticsEnabled = ConfigManager.get('features.analytics.enabled', true);
    if (analyticsEnabled) {
      Logger.userAction(action, { category, label, value });
      
      // Send to analytics service
      if (typeof window !== 'undefined' && window.gtag) {
        window.gtag('event', action, {
          event_category: category,
          event_label: label,
          value: value,
        });
      }
    }
  },

  /**
   * Track user interaction
   * @param {string} element - Element interacted with
   * @param {string} action - Interaction action
   * @param {Object} data - Additional data
   */
  trackInteraction: (element, action, data = {}) => {
    AnalyticsMonitor.trackEvent(action, 'Interaction', element);
    Logger.userAction(`${element}_${action}`, data);
  },
};

/**
 * Health Monitor
 */
export const HealthMonitor = {
  /**
   * Check application health
   * @returns {Object} Health status
   */
  checkHealth: () => {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      checks: {},
    };

    // Check memory usage
    if (typeof performance !== 'undefined' && performance.memory) {
      const memory = performance.memory;
      health.checks.memory = {
        status: memory.usedJSHeapSize < memory.jsHeapSizeLimit * 0.9 ? 'healthy' : 'warning',
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        limit: memory.jsHeapSizeLimit,
      };
    }

    // Check local storage
    try {
      localStorage.setItem('health_check', 'test');
      localStorage.removeItem('health_check');
      health.checks.localStorage = { status: 'healthy' };
    } catch (error) {
      health.checks.localStorage = { status: 'error', error: error.message };
      health.status = 'degraded';
    }

    // Check network connectivity
    if (typeof navigator !== 'undefined') {
      health.checks.network = {
        status: navigator.onLine ? 'healthy' : 'error',
        online: navigator.onLine,
      };
      
      if (!navigator.onLine) {
        health.status = 'degraded';
      }
    }

    return health;
  },

  /**
   * Start health monitoring
   * @param {number} interval - Check interval in milliseconds
   */
  startMonitoring: (interval = 60000) => {
    setInterval(() => {
      const health = HealthMonitor.checkHealth();
      
      if (health.status !== 'healthy') {
        Logger.warn('Health Check Warning', health);
      } else {
        Logger.debug('Health Check Passed', health);
      }
    }, interval);
  },
};

/**
 * Monitoring utilities
 */
export const MonitoringUtils = {
  /**
   * Create monitoring context for a domain
   * @param {string} domain - Domain name
   * @returns {Object} Domain monitoring context
   */
  createDomainContext: (domain) => ({
    logger: Logger.createChild({ domain }),
    
    trackPerformance: (name, fn) => 
      PerformanceMonitor.measure(`${domain}_${name}`, fn),
    
    reportError: (error, context) => 
      ErrorMonitor.reportError(error, { domain, ...context }),
    
    trackEvent: (action, label, value) => 
      AnalyticsMonitor.trackEvent(action, domain, label, value),
  }),

  /**
   * Create monitoring context for a component
   * @param {string} componentName - Component name
   * @returns {Object} Component monitoring context
   */
  createComponentContext: (componentName) => ({
    logger: Logger.createChild({ component: componentName }),
    
    startRender: () => PerformanceMonitor.startRender(componentName),
    
    reportError: (error, context) => 
      ErrorMonitor.reportComponentError(error, componentName, context),
    
    trackLifecycle: (event, data) => 
      Logger.componentLifecycle(componentName, event, data),
  }),

  /**
   * Initialize all monitoring systems
   */
  initializeAll: () => {
    ErrorMonitor.initialize();
    AnalyticsMonitor.initialize();
    HealthMonitor.startMonitoring();
    
    Logger.info('Monitoring systems initialized');
  },
};

// Initialize monitoring on module load
if (typeof window !== 'undefined') {
  MonitoringUtils.initializeAll();
}

// Export default logger
export default Logger;
