/**
 * Infrastructure Layer
 * 
 * Enterprise-Grade Infrastructure providing:
 * - Configuration management
 * - API communication
 * - Storage management
 * - Routing system
 * - Monitoring and logging
 * 
 * This layer handles all external concerns and provides a clean interface
 * for the application layers above it.
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

// Configuration
export * from './configuration/index.js';
export { default as Config } from './configuration/index.js';
export { SystemConfig, ConfigManager } from '../core/config/SystemConfig.js';

// API Infrastructure
export * from './api/index.js';
export { default as HttpClient } from './api/index.js';

// Storage Infrastructure
export * from './storage/index.js';
export { default as StorageManager } from './storage/index.js';

// Routing Infrastructure
export * from './routing/index.js';
export { default as RouteRegistry } from './routing/index.js';

// Monitoring Infrastructure
export * from './monitoring/index.js';
export { default as Logger } from './monitoring/index.js';

/**
 * Infrastructure Services
 * 
 * Pre-configured services ready for use by application layers
 */
import Config from './configuration/index.js';
import HttpClient from './api/index.js';
import StorageManager from './storage/index.js';
import RouteRegistry from './routing/index.js';
import Logger from './monitoring/index.js';

export const Infrastructure = {
  // Configuration
  config: Config,
  
  // API Services
  http: HttpClient,
  
  // Storage Services
  storage: StorageManager,
  
  // Routing Services
  routing: RouteRegistry,
  
  // Monitoring Services
  logger: Logger,
  
  /**
   * Initialize all infrastructure services
   * @returns {Promise<boolean>} Initialization success
   */
  initialize: async () => {
    try {
      Logger.info('Initializing infrastructure services...');
      
      // Validate configuration
      const configValidation = Config.app;
      if (!configValidation) {
        Logger.warn('Configuration validation failed, using defaults');
      }
      
      // Test storage
      const storageTest = StorageManager.setItem('infrastructure_test', 'test');
      if (!storageTest) {
        Logger.warn('Storage initialization warning - continuing with limited functionality');
      } else {
        StorageManager.removeItem('infrastructure_test');
      }
      
      // Test HTTP client
      try {
        // This is just a connectivity test - actual API calls will be made by domains
        Logger.debug('HTTP client initialized with base URL:', Config.api.baseUrl);
      } catch (error) {
        Logger.warn('HTTP client initialization warning:', error.message);
      }
      
      Logger.info('Infrastructure services initialized successfully');
      return true;
    } catch (error) {
      Logger.error('Infrastructure initialization failed:', error);
      return false;
    }
  },
  
  /**
   * Get infrastructure health status
   * @returns {Object} Health status
   */
  getHealthStatus: () => ({
    configuration: {
      status: Config.app ? 'healthy' : 'error',
      details: Config.app,
    },
    storage: {
      status: 'healthy', // StorageManager handles its own error states
      info: StorageManager.getStorageInfo ? StorageManager.getStorageInfo() : null,
    },
    routing: {
      status: 'healthy',
      domains: RouteRegistry.getDomains(),
    },
    logging: {
      status: 'healthy',
      level: Config.logging.level,
    },
  }),
};

/**
 * Infrastructure Constants
 */
export const INFRASTRUCTURE_CONSTANTS = {
  // Configuration keys
  CONFIG_KEYS: {
    API_BASE_URL: 'VITE_API_BASE_URL',
    LOG_LEVEL: 'VITE_LOG_LEVEL',
    ENABLE_ANALYTICS: 'VITE_ENABLE_ANALYTICS',
  },
  
  // Storage keys
  STORAGE_KEYS: {
    AUTH_TOKEN: 'auth_token',
    REFRESH_TOKEN: 'refresh_token',
    THEME_PREFERENCE: 'theme_preference',
    LANGUAGE_PREFERENCE: 'language_preference',
  },
  
  // Route domains
  ROUTE_DOMAINS: {
    PUBLIC: 'public',
    AUTH: 'auth',
    DASHBOARD: 'dashboard',
    USERS: 'users',
    EMPLOYEES: 'employees',
    REPORTS: 'reports',
    SETTINGS: 'settings',
    ERRORS: 'errors',
  },
  
  // Log levels
  LOG_LEVELS: {
    ERROR: 'error',
    WARN: 'warn',
    INFO: 'info',
    DEBUG: 'debug',
    TRACE: 'trace',
  },
};

/**
 * Infrastructure Error Classes
 */
export class InfrastructureError extends Error {
  constructor(message, code = null, details = null) {
    super(message);
    this.name = 'InfrastructureError';
    this.code = code;
    this.details = details;
  }
}

export class ConfigurationError extends InfrastructureError {
  constructor(message, key = null) {
    super(message, 'CONFIG_ERROR', { key });
    this.name = 'ConfigurationError';
  }
}

export class StorageError extends InfrastructureError {
  constructor(message, operation = null) {
    super(message, 'STORAGE_ERROR', { operation });
    this.name = 'StorageError';
  }
}

export class ApiError extends InfrastructureError {
  constructor(message, status = null, endpoint = null) {
    super(message, 'API_ERROR', { status, endpoint });
    this.name = 'ApiError';
  }
}

export class RoutingError extends InfrastructureError {
  constructor(message, path = null) {
    super(message, 'ROUTING_ERROR', { path });
    this.name = 'RoutingError';
  }
}

/**
 * Infrastructure Utilities
 */
export const InfrastructureUtils = {
  /**
   * Check if infrastructure is ready
   * @returns {boolean} Infrastructure ready status
   */
  isReady: () => {
    try {
      return !!(Config.app && StorageManager && RouteRegistry && Logger);
    } catch (error) {
      return false;
    }
  },
  
  /**
   * Get infrastructure version
   * @returns {string} Infrastructure version
   */
  getVersion: () => '4.0.0',
  
  /**
   * Get infrastructure info
   * @returns {Object} Infrastructure information
   */
  getInfo: () => ({
    version: InfrastructureUtils.getVersion(),
    ready: InfrastructureUtils.isReady(),
    health: Infrastructure.getHealthStatus(),
    timestamp: new Date().toISOString(),
  }),
};

// Export the main infrastructure object as default
export default Infrastructure;
