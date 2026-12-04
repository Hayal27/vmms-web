/**
 * Infrastructure Configuration Module
 * 
 * Enterprise-Grade Centralized Configuration Management providing:
 * - Environment-based configuration with validation
 * - UI/UX configuration for complete customization
 * - Routing configuration with permissions and guards
 * - Feature flags for dynamic feature control
 * - Performance and security configurations
 * 
 * @author VMMS Development Team
 * @version 5.0.0
 */

import { SystemConfig, ConfigManager } from '../../core/config/SystemConfig.js';

// Export configuration utilities using SystemConfig
export const getConfig = (key, defaultValue) => ConfigManager.get(key, defaultValue);
export const isProduction = () => SystemConfig.environment.isProduction;
export const isDevelopment = () => SystemConfig.environment.isDevelopment;
export const getMode = () => SystemConfig.environment.mode;

/**
 * Configuration constants for easy access
 */
export const CONFIG_KEYS = {
  // Application
  APP_NAME: 'VITE_APP_NAME',
  APP_VERSION: 'VITE_APP_VERSION',
  APP_DESCRIPTION: 'VITE_APP_DESCRIPTION',
  
  // API
  API_BASE_URL: 'VITE_API_BASE_URL',
  API_TIMEOUT: 'VITE_API_TIMEOUT',
  API_RETRY_ATTEMPTS: 'VITE_API_RETRY_ATTEMPTS',
  API_RETRY_DELAY: 'VITE_API_RETRY_DELAY',
  
  // Security
  TOKEN_EXPIRY: 'VITE_TOKEN_EXPIRY',
  SESSION_TIMEOUT: 'VITE_SESSION_TIMEOUT',
  MAX_LOGIN_ATTEMPTS: 'VITE_MAX_LOGIN_ATTEMPTS',
  LOCKOUT_DURATION: 'VITE_LOCKOUT_DURATION',
  
  // Theme
  DEFAULT_THEME: 'VITE_DEFAULT_THEME',
  ENABLE_DARK_MODE: 'VITE_ENABLE_DARK_MODE',
  
  // Features
  ENABLE_NOTIFICATIONS: 'VITE_ENABLE_NOTIFICATIONS',
  ENABLE_ANALYTICS: 'VITE_ENABLE_ANALYTICS',
  ENABLE_EXPORT: 'VITE_ENABLE_EXPORT',
  ENABLE_REALTIME: 'VITE_ENABLE_REALTIME',
  ENABLE_ADVANCED_SEARCH: 'VITE_ENABLE_ADVANCED_SEARCH',
  
  // Performance
  ENABLE_LAZY_LOADING: 'VITE_ENABLE_LAZY_LOADING',
  ENABLE_VIRTUALIZATION: 'VITE_ENABLE_VIRTUALIZATION',
  CHUNK_SIZE: 'VITE_CHUNK_SIZE',
  CACHE_TIMEOUT: 'VITE_CACHE_TIMEOUT',
  
  // UI
  TABLE_PAGE_SIZE: 'VITE_TABLE_PAGE_SIZE',
  ANIMATIONS_ENABLED: 'VITE_ANIMATIONS_ENABLED',
  
  // Logging
  LOG_LEVEL: 'VITE_LOG_LEVEL',
  ENABLE_CONSOLE_LOGS: 'VITE_ENABLE_CONSOLE_LOGS',
  ENABLE_REMOTE_LOGGING: 'VITE_ENABLE_REMOTE_LOGGING',
  REMOTE_LOG_ENDPOINT: 'VITE_REMOTE_LOG_ENDPOINT',
};

/**
 * Enterprise-Grade Centralized Configuration Object
 * Provides unified access to all configuration aspects with full customization
 */
const Config = {
  // Environment Configuration
  get: (key, defaultValue) => ConfigManager.get(key, defaultValue),
  
  // Application Configuration
  app: SystemConfig.app,

  // API Configuration
  api: {
    baseUrl: getConfig(CONFIG_KEYS.API_BASE_URL),
    timeout: getConfig(CONFIG_KEYS.API_TIMEOUT),
    retryAttempts: getConfig(CONFIG_KEYS.API_RETRY_ATTEMPTS),
    retryDelay: getConfig(CONFIG_KEYS.API_RETRY_DELAY),
  },

  // Security Configuration
  security: {
    tokenExpiry: getConfig(CONFIG_KEYS.TOKEN_EXPIRY),
    sessionTimeout: getConfig(CONFIG_KEYS.SESSION_TIMEOUT),
    maxLoginAttempts: getConfig(CONFIG_KEYS.MAX_LOGIN_ATTEMPTS),
    lockoutDuration: getConfig(CONFIG_KEYS.LOCKOUT_DURATION),
    tokenKey: 'vmms_token',
    refreshTokenKey: 'vmms_refresh_token',
  },

  // Theme Configuration
  theme: {
    default: getConfig(CONFIG_KEYS.DEFAULT_THEME),
    enableDarkMode: getConfig(CONFIG_KEYS.ENABLE_DARK_MODE),
  },

  // UI Configuration (Enhanced)
  ui: SystemConfig.ui,

  // Routing Configuration
  routing: SystemConfig.routing,

  // Feature Flags (Enhanced)
  features: SystemConfig.features,

  // Performance Configuration
  performance: {
    enableLazyLoading: getConfig(CONFIG_KEYS.ENABLE_LAZY_LOADING),
    enableVirtualization: getConfig(CONFIG_KEYS.ENABLE_VIRTUALIZATION),
    chunkSize: getConfig(CONFIG_KEYS.CHUNK_SIZE),
    cacheTimeout: getConfig(CONFIG_KEYS.CACHE_TIMEOUT),
  },

  // Logging Configuration
  logging: {
    level: getConfig(CONFIG_KEYS.LOG_LEVEL),
    enableConsole: getConfig(CONFIG_KEYS.ENABLE_CONSOLE_LOGS),
    enableRemote: getConfig(CONFIG_KEYS.ENABLE_REMOTE_LOGGING),
    remoteEndpoint: getConfig(CONFIG_KEYS.REMOTE_LOG_ENDPOINT),
  },
};

// Initialize configuration
console.log('✅ VMMS Configuration initialized successfully from SystemConfig');

// Export centralized configuration
export { SystemConfig, ConfigManager } from '../../core/config/SystemConfig.js';

// Export configuration utilities
export const isFeatureEnabled = (path) => ConfigManager.get(`features.${path}`, false);
export const getFeatureConfig = (path) => ConfigManager.get(`features.${path}`);
export const getUIConfig = (path) => ConfigManager.get(`ui.${path}`);
export const getRouteConfig = (path) => ConfigManager.get(`routing.${path}`);
export const areAnimationsEnabled = () => ConfigManager.get('ui.components.animations.enabled', true);

export default Config;
